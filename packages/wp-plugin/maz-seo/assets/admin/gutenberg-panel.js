/**
 * Gutenberg panel — uses localized seoautoHelperEditor; admin only.
 */
(function (wp) {
  if (!wp || !wp.plugins || !window.seoautoHelperEditor) return;
  if (!seoautoHelperEditor.publishGuard && !seoautoHelperEditor.aiAssistant) return;

  var registerPlugin = wp.plugins.registerPlugin;
  var PluginDocumentSettingPanel = wp.editPost.PluginDocumentSettingPanel;
  var el = wp.element.createElement;
  var Button = wp.components.Button;
  var useState = wp.element.useState;

  function Panel() {
    var state = useState('');
    var msg = state[0];
    var setMsg = state[1];
    var suggestionState = useState(null),
      suggestions = suggestionState[0],
      setSuggestions = suggestionState[1];
    var selectedState = useState({}),
      selected = selectedState[0],
      setSelected = selectedState[1];
    var batchState = useState(0),
      batchId = batchState[0],
      setBatchId = batchState[1];
    var busyState = useState(false),
      busy = busyState[0],
      setBusy = busyState[1];
    function poll(action, id, round) {
      return post(action, { job_id: id }).then(function (res) {
        if (!res || !res.success)
          throw new Error((res && res.data && res.data.message) || 'Không kiểm tra được job.');
        if (res.data.status === 'completed') return res.data;
        if (res.data.status === 'failed' || round >= 60)
          throw new Error(res.data.message || 'Chưa có kết quả. Vui lòng kiểm tra lại sau.');
        return new Promise(function (resolve) {
          setTimeout(resolve, 2000);
        }).then(function () {
          return poll(action, id, round + 1);
        });
      });
    }
    function failed(err) {
      setMsg(err.message || 'Lỗi kết nối.');
      setBusy(false);
    }

    function collect() {
      var ed = wp.data.select('core/editor');
      return {
        action: 'maz_seo_pg_check',
        nonce: seoautoHelperEditor.nonce,
        post_id: ed.getCurrentPostId(),
        post_type: ed.getCurrentPostType(),
        post_status: ed.getEditedPostAttribute('status'),
        title: ed.getEditedPostAttribute('title') || '',
        content: ed.getEditedPostAttribute('content') || '',
        excerpt: ed.getEditedPostAttribute('excerpt') || '',
      };
    }

    function post(action, extra) {
      var body = Object.assign(collect(), extra || {}, { action: action });
      var form = new FormData();
      Object.keys(body).forEach(function (k) {
        form.append(k, body[k] == null ? '' : body[k]);
      });
      return fetch(seoautoHelperEditor.ajaxUrl, {
        method: 'POST',
        body: form,
        credentials: 'same-origin',
      }).then(function (r) {
        return r.json();
      });
    }

    return el(
      PluginDocumentSettingPanel,
      { name: 'maz-seo-panel', title: 'MAZ SEO Guard / AI', className: 'maz-seo-gutenberg' },
      seoautoHelperEditor.publishGuard &&
        el(
          Button,
          {
            isSecondary: true,
            disabled: busy,
            onClick: function () {
              setMsg(seoautoHelperEditor.i18n.checking);
              post('maz_seo_pg_check')
                .then(function (res) {
                  if (res && res.success) {
                    var n = (res.data.issues || []).length;
                    setMsg(
                      n + ' cảnh báo · ' + (res.data.elapsed_ms || '?') + 'ms · không chặn đăng',
                    );
                    post('maz_seo_pg_intent')
                      .then(function (job) {
                        if (!job.success) throw new Error('Không đối chiếu được từ khóa.');
                        return poll('maz_seo_pg_intent_status', job.data.job_id, 0);
                      })
                      .then(function (data) {
                        var r = data.result || {};
                        setMsg(
                          n +
                            ' cảnh báo · đối chiếu từ khóa: ' +
                            (r.duplicate_risk || 'unknown') +
                            ' · ' +
                            (r.message || ''),
                        );
                      }, failed);
                  } else {
                    setMsg((res && res.data && res.data.message) || 'Lỗi');
                  }
                })
                .catch(failed);
            },
          },
          'Publish Guard',
        ),
      seoautoHelperEditor.aiAssistant &&
        el(
          Button,
          {
            isSecondary: true,
            disabled: busy,
            style: { marginLeft: '8px' },
            onClick: function () {
              if (!collect().post_id) {
                setMsg('Hãy lưu bản nháp trước.');
                return;
              }
              setBusy(true);
              setMsg('AI đang tạo gợi ý…');
              setSuggestions(null);
              post('maz_seo_ai_suggest')
                .then(function (res) {
                  if (!res || !res.success)
                    throw new Error(
                      (res && res.data && res.data.message) || 'Không tạo được gợi ý.',
                    );
                  return poll('maz_seo_ai_suggest_status', res.data.job_id, 0);
                })
                .then(function (data) {
                  setSuggestions(data.suggestions || {});
                  setSelected({
                    title: true,
                    meta_description: true,
                    focus_keyword: true,
                    excerpt: true,
                  });
                  setMsg('Chọn trường và áp dụng sau khi xem trước. Nội dung bài được giữ nguyên.');
                  setBusy(false);
                }, failed);
            },
          },
          'AI SEO',
        ),
      suggestions &&
        el(
          'div',
          null,
          Object.keys({ title: 1, meta_description: 1, focus_keyword: 1, excerpt: 1 })
            .filter(function (key) {
              return suggestions[key];
            })
            .map(function (key) {
              var labels = {
                title: 'Tiêu đề SEO',
                meta_description: 'Mô tả SEO',
                focus_keyword: 'Từ khóa',
                excerpt: 'Tóm tắt',
              };
              return el(
                'div',
                { key: key },
                el(
                  'label',
                  null,
                  el('input', {
                    type: 'checkbox',
                    checked: !!selected[key],
                    onChange: function (e) {
                      var next = Object.assign({}, selected);
                      next[key] = e.target.checked;
                      setSelected(next);
                    },
                  }),
                  labels[key],
                ),
                el('p', null, String(suggestions[key])),
              );
            }),
          el(
            Button,
            {
              isPrimary: true,
              disabled: busy,
              onClick: function () {
                var chosen = {};
                Object.keys(selected).forEach(function (key) {
                  if (selected[key]) chosen[key] = suggestions[key];
                });
                if (!Object.keys(chosen).length) return;
                setBusy(true);
                post('maz_seo_ai_apply', { suggestions: JSON.stringify(chosen) })
                  .then(function (res) {
                    if (!res.success)
                      throw new Error((res.data && res.data.message) || 'Không áp dụng được.');
                    setBatchId(res.data.batch_id);
                    setSuggestions(null);
                    setBusy(false);
                    setMsg('Đã áp dụng và lưu backup. Tải lại trình soạn thảo để đồng bộ dữ liệu.');
                  }, failed)
                  .catch(failed);
              },
            },
            'Áp dụng trường đã chọn',
          ),
        ),
      !!batchId &&
        el(
          Button,
          {
            isSecondary: true,
            disabled: busy,
            onClick: function () {
              setBusy(true);
              post('maz_seo_ai_rollback', { batch_id: batchId })
                .then(function (res) {
                  if (!res.success) throw new Error('Không khôi phục được.');
                  setBatchId(0);
                  setBusy(false);
                  setMsg('Đã khôi phục. Hãy tải lại trình soạn thảo.');
                }, failed)
                .catch(failed);
            },
          },
          'Khôi phục bản trước',
        ),
      el('p', { className: 'description' }, msg || seoautoHelperEditor.i18n.noBlock),
    );
  }

  registerPlugin('maz-seo-editor', { render: Panel });
})(window.wp);
