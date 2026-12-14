"""Disk budget for the supported single-filesystem K3s dev node."""
import math

GIB = 1024 ** 3
# Kubelet defaults: imagefs.available <15%, nodefs.available <10%.
# Both stores are on / on the current VPS, so the larger threshold applies.
IMAGEFS_FREE_FRACTION = 0.15


def required_free_bytes(total_bytes, config, bootstrap=False):
    if total_bytes <= 0:
        raise ValueError('Invalid filesystem capacity')
    working_set = config.get('release_working_set_gib', 4)
    if not isinstance(working_set, (int, float)) or not 1 <= working_set <= 32:
        raise ValueError('Invalid release_working_set_gib')
    # Initial installation also pulls packaged components and writes cluster state.
    platform = 1.5 if bootstrap else 0
    budget = math.ceil(total_bytes * IMAGEFS_FREE_FRACTION + (working_set + platform) * GIB)
    return max(math.ceil(config['minimum_free_gib'] * GIB), budget)


def capacity_report(total_bytes, available_bytes, config, bootstrap=False):
    required = required_free_bytes(total_bytes, config, bootstrap)
    return {'total_bytes': total_bytes, 'available_bytes': available_bytes,
            'required_available_bytes': required, 'shortfall_bytes': max(0, required - available_bytes),
            'ready': available_bytes >= required, 'imagefs_free_fraction': IMAGEFS_FREE_FRACTION,
            'working_set_gib': config.get('release_working_set_gib', 4), 'bootstrap': bootstrap}
