/** MAZ editor: explicit preview/apply, bounded polling, text-only rendering. */
(function ($) {
  'use strict';
  if (!window.seoautoHelperEditor) return;
  var cfg = window.seoautoHelperEditor;
  function draft($root) {
    var content = $('#content').val() || '';
    if (window.tinymce && tinymce.get('content')) content = tinymce.get('content').getContent();
    return {
      nonce: cfg.nonce,
      post_id: Number($root.data('post-id') || $('#post_ID').val() || 0),
      post_type: $('#post_type').val() || 'post',
      post_status: $('#post_status').val() || 'draft',
      title: $('#title').val() || '',
      content: content,
      excerpt: $('#excerpt').val() || '',
    };
  }
  function request(action, data) {
    return $.post(cfg.ajaxUrl, $.extend({ nonce: cfg.nonce, action: action }, data)).then(
      function (res) {
        if (!res || !res.success)
          throw new Error((res && res.data && res.data.message) || 'Không thực hiện được yêu cầu.');
        return res.data;
      },
    );
  }
  function poll(action, job, postId, round) {
    return request(action, { job_id: job, post_id: postId }).then(function (data) {
      if (data.status === 'completed') return data;
      if (data.status === 'failed')
        throw new Error(data.message || 'Xử lý thất bại. Kiểm tra cấu hình AI và thử lại.');
      if (round >= 60) throw new Error('Xử lý lâu hơn dự kiến. Vui lòng thử kiểm tra lại sau.');
      return $.Deferred(function (wait) {
        setTimeout(wait.resolve, 2000);
      })
        .promise()
        .then(function () {
          return poll(action, job, postId, round + 1);
        });
    });
  }
  function error($box, err) {
    $box.empty().append($('<p>').text(err.message || 'Lỗi kết nối. Vui lòng thử lại.'));
  }
  function preview($root, $box, suggestions) {
    $box
      .empty()
      .append($('<p>').text('Xem và chọn trường cần áp dụng. Nội dung bài viết được giữ nguyên.'));
    var fields = {
      title: 'Tiêu đề SEO',
      meta_description: 'Mô tả SEO',
      focus_keyword: 'Từ khóa chính',
      excerpt: 'Tóm tắt',
    };
    var checks = {};
    Object.keys(fields).forEach(function (key) {
      if (!suggestions[key]) return;
      var $check = $('<input type="checkbox">').prop('checked', true);
      checks[key] = $check;
      $box.append(
        $('<label>')
          .css('display', 'block')
          .append($check, document.createTextNode(' ' + fields[key])),
      );
      $box.append($('<p>').text(String(suggestions[key])));
    });
    if (Array.isArray(suggestions.outline))
      $box.append($('<p>').text('Dàn ý: ' + suggestions.outline.join(' · ')));
    if (suggestions.cta) $box.append($('<p>').text('CTA: ' + suggestions.cta));
    var $apply = $('<button type="button" class="button button-primary">').text(
      'Áp dụng trường đã chọn',
    );
    $box.append($apply);
    $apply.on('click', function () {
      var selected = {};
      Object.keys(checks).forEach(function (key) {
        if (checks[key].prop('checked')) selected[key] = suggestions[key];
      });
      if (!Object.keys(selected).length) return;
      $apply.prop('disabled', true);
      request('maz_seo_ai_apply', {
        post_id: draft($root).post_id,
        suggestions: JSON.stringify(selected),
      }).then(
        function (result) {
          $box
            .empty()
            .append(
              $('<p>').text(
                'Đã áp dụng. Bản sao lưu được giữ để khôi phục. Tải lại trình soạn thảo để đồng bộ dữ liệu.',
              ),
            );
          var $rollback = $('<button type="button" class="button">').text('Khôi phục bản trước');
          $box.append($rollback);
          $rollback.on('click', function () {
            $rollback.prop('disabled', true);
            request('maz_seo_ai_rollback', { batch_id: result.batch_id }).then(
              function () {
                $box.text('Đã khôi phục. Hãy tải lại trình soạn thảo.');
              },
              function (err) {
                error($box, err);
              },
            );
          });
        },
        function (err) {
          error($box, err);
        },
      );
    });
  }
  $(document).on('click', '.seoauto-pg-run', function (event) {
    event.preventDefault();
    var $root = $('#maz-seo-classic-panel'),
      $box = $root.find('.seoauto-editor-results'),
      $button = $(this),
      payload = draft($root);
    $button.prop('disabled', true);
    $box.text('Đang kiểm tra…');
    request('maz_seo_pg_check', payload)
      .then(function (data) {
        $box.empty();
        var issues = data.issues || [];
        if (!issues.length) $box.append($('<p>').text('Không có cảnh báo từ bộ kiểm tra nhanh.'));
        issues.forEach(function (issue) {
          $box.append(
            $('<p>').text((issue.severity || '') + ' · ' + (issue.message || issue.code || '')),
          );
        });
        $box.append($('<p>').text('Đang đối chiếu từ khóa trong dự án…'));
        return request('maz_seo_pg_intent', payload);
      })
      .then(function (job) {
        return poll('maz_seo_pg_intent_status', job.job_id, payload.post_id, 0);
      })
      .then(
        function (data) {
          var result = data.result || {};
          $box.append(
            $('<p>').text(
              'Đối chiếu từ khóa: ' +
                (result.duplicate_risk || 'chưa xác định') +
                ' · ' +
                (result.similar_count || 0) +
                ' kết quả. ' +
                (result.message || ''),
            ),
          );
          $box.append($('<p>').text(cfg.i18n.noBlock));
        },
        function (err) {
          error($box, err);
        },
      )
      .always(function () {
        $button.prop('disabled', false);
      });
  });
  $(document).on('click', '.seoauto-ai-run', function (event) {
    event.preventDefault();
    var $root = $('#maz-seo-classic-panel'),
      $box = $root.find('.seoauto-editor-results'),
      $button = $(this),
      payload = draft($root);
    if (!payload.post_id) {
      $box.text('Hãy lưu bản nháp trước khi xin gợi ý AI.');
      return;
    }
    $button.prop('disabled', true);
    $box.text('AI đang tạo gợi ý…');
    request('maz_seo_ai_suggest', payload)
      .then(function (job) {
        return poll('maz_seo_ai_suggest_status', job.job_id, payload.post_id, 0);
      })
      .then(
        function (data) {
          preview($root, $box, data.suggestions || {});
        },
        function (err) {
          error($box, err);
        },
      )
      .always(function () {
        $button.prop('disabled', false);
      });
  });
})(jQuery);
