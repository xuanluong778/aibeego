"""Execute the exact production Lua script with an isolated Redis command fixture.

Requires lupa (Lua runtime). No Redis connection, network or application DB.
Optional local install: python -m pip install --target .tmp/security-test-deps lupa
Run: python -B scripts/test-security-rate-limit-lua.py
This verifies Lua behavior; it is not an integration test against a Redis server.
"""
from pathlib import Path
import re
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / '.tmp/security-test-deps'))
from lupa import LuaRuntime

SOURCE = (ROOT / 'apps/api/src/common/services/rate-limit.service.ts').read_text(encoding='utf-8')
SCRIPT = re.search(r'const RATE_LIMIT_SCRIPT\s*=\s*`([\s\S]+?)`;', SOURCE).group(1)


class RedisFixture:
    """Redis command semantics, independent of the quota implementation."""
    def __init__(self):
        self.now = 100000
        self.values = {}
        self.expiry = {}

    def advance(self, milliseconds):
        self.now += milliseconds
        for key, expires in list(self.expiry.items()):
            if expires <= self.now:
                self.values.pop(key, None)
                self.expiry.pop(key, None)

    def call(self, command, *args):
        if command == 'TIME':
            return [str(self.now // 1000), str((self.now % 1000) * 1000)]
        key = args[0]
        if command == 'INCR':
            self.values[key] = self.values.get(key, 0) + 1
            return self.values[key]
        if command == 'PEXPIRE':
            if key not in self.values:
                return 0
            self.expiry[key] = self.now + int(args[1])
            return 1
        if command == 'ZCARD':
            return len(self.values.get(key, {}))
        if command == 'ZSCORE':
            value = self.values.get(key, {}).get(args[1])
            return False if value is None else str(value)
        if command == 'ZADD':
            members = self.values.setdefault(key, {})
            added = args[2] not in members
            members[args[2]] = float(args[1])
            return int(added)
        if command == 'ZREMRANGEBYSCORE':
            members = self.values.get(key, {})
            lower = float('-inf') if args[1] == '-inf' else float(args[1])
            upper = float(args[2])
            removed = [member for member, score in members.items() if lower <= score <= upper]
            for member in removed:
                del members[member]
            if not members:
                self.values.pop(key, None)
                self.expiry.pop(key, None)
            return len(removed)
        raise AssertionError('Unexpected Redis command: ' + command)


class ScriptClient:
    def __init__(self, db, name):
        self.db = db
        self.name = name
        self.sequence = 0
        self.lua = LuaRuntime(unpack_returned_tuples=True)
        def call(command, *args):
            result = db.call(command, *args)
            return self.lua.table_from(result) if isinstance(result, list) else result
        self.lua.globals().redis = self.lua.table_from({'call': call})

    def check(self, key, limit=2, window=1000, global_limit=100, keys=10, hits=20):
        self.sequence += 1
        self.lua.globals().KEYS = self.lua.table_from([
            'rate-limit:{api}:' + key, 'rate-limit:{api}:global',
            'rate-limit:{api}:buckets', 'rate-limit:{api}:hits'])
        self.lua.globals().ARGV = self.lua.table_from([
            str(window), str(limit), f'{self.name}-{self.sequence}',
            str(global_limit), str(keys), str(hits)])
        return self.lua.execute(SCRIPT)


class ProductionLuaTests(unittest.TestCase):
    def test_sliding_window_and_exact_expiry_across_two_clients(self):
        db = RedisFixture()
        a, b = ScriptClient(db, 'a'), ScriptClient(db, 'b')
        self.assertEqual(a.check('same'), 1)
        self.assertEqual(b.check('same'), 1)
        self.assertEqual(a.check('same'), 0)
        db.advance(999)
        self.assertEqual(b.check('same'), 0)
        db.advance(1)
        self.assertEqual(b.check('same'), 1)

    def test_key_capacity_does_not_evict_active_budgets(self):
        db = RedisFixture()
        a = ScriptClient(db, 'a')
        self.assertEqual(a.check('a', limit=1, keys=2), 1)
        self.assertEqual(a.check('b', limit=1, keys=2), 1)
        self.assertEqual(a.check('c', limit=1, keys=2), 0)
        self.assertEqual(a.check('a', limit=1, keys=2), 0)
        self.assertEqual(db.call('ZCARD', 'rate-limit:{api}:buckets'), 2)
        db.advance(1000)
        self.assertEqual(a.check('c', limit=1, keys=2), 1)

    def test_total_hit_capacity_recovers_at_expiry(self):
        db = RedisFixture()
        a = ScriptClient(db, 'a')
        self.assertEqual(a.check('a', window=100, hits=3), 1)
        db.advance(20)
        self.assertEqual(a.check('b', window=100, hits=3), 1)
        self.assertEqual(a.check('c', window=100, hits=3), 1)
        self.assertEqual(a.check('d', window=100, hits=3), 0)
        db.advance(80)
        self.assertEqual(a.check('d', window=100, hits=3), 1)
        self.assertEqual(db.call('ZCARD', 'rate-limit:{api}:hits'), 3)

    def test_aggregate_budget_is_shared_and_every_key_expires(self):
        db = RedisFixture()
        a, b = ScriptClient(db, 'a'), ScriptClient(db, 'b')
        self.assertEqual(a.check('a', limit=1, window=100000, global_limit=3), 1)
        self.assertEqual(b.check('b', limit=1, window=100000, global_limit=3), 1)
        self.assertEqual(a.check('c', limit=1, window=100000, global_limit=3), 1)
        self.assertEqual(b.check('d', limit=1, window=100000, global_limit=3), 0)
        self.assertEqual(set(db.values), set(db.expiry))
        db.advance(60000)
        self.assertEqual(b.check('d', limit=1, window=100000, global_limit=3), 1)
        self.assertEqual(a.check('a', limit=1, window=100000, global_limit=3), 0)
        db.advance(86400000)
        self.assertEqual(db.values, {})


if __name__ == '__main__':
    unittest.main(verbosity=2)
