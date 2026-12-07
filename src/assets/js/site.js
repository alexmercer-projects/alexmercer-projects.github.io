// Alex Mercer Projects: small progressive enhancements. The site works without this file.
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  // ----- Work grid: filters and "show all" -----
  var grid = document.getElementById('work-grid');
  if (grid) {
    var items = Array.prototype.slice.call(grid.children);
    var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
    var moreWrap = document.getElementById('more');
    var moreBtn = moreWrap ? moreWrap.querySelector('button') : null;
    var status = document.getElementById('grid-status');
    var initial = parseInt(grid.getAttribute('data-initial') || '9', 10);
    var expanded = false;
    var moreLabel = moreBtn ? moreBtn.textContent : '';
    var current = 'all';

    var featuredCount = items.filter(function (li) { return li.hasAttribute('data-featured'); }).length;

    var apply = function (announce) {
      var shown = 0;
      items.forEach(function (li) {
        // In "All", a featured piece is hidden from the grid because it already sits large above it.
        var isFeatured = li.hasAttribute('data-featured');
        var match = current === 'all' ? !isFeatured : li.getAttribute('data-group') === current;
        var visible = match && (current !== 'all' || expanded || shown < initial);
        li.hidden = !visible;
        if (visible) shown++;
      });
      var total = current === 'all' ? items.length : shown;
      if (moreWrap) moreWrap.hidden = current !== 'all' || (items.length - featuredCount) <= initial;
      if (moreBtn) {
        moreBtn.textContent = expanded ? moreBtn.getAttribute('data-less') : moreLabel;
        moreBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
      if (status && announce) {
        status.textContent = current === 'all'
          ? (expanded ? 'All ' + items.length + ' projects.' : 'Showing ' + (shown + featuredCount) + ' of ' + items.length + ' projects.')
          : 'Showing ' + total + (total === 1 ? ' project' : ' projects') + ' in this category.';
      }
    };

    var choose = function (chip, announce) {
      current = chip.getAttribute('data-filter');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      apply(announce);
    };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        choose(chip, true);
        // Give the current view a bookmarkable address.
        var slug = chip.getAttribute('data-slug');
        if (window.history && history.replaceState) history.replaceState(null, '', slug ? '#' + slug : '#work');
      });
    });

    var fromHash = function () {
      var slug = location.hash.slice(1).toLowerCase();
      var chip = chips.find(function (c) {
        return c.dataset.slug === slug || (slug && c.dataset.aliases.split(' ').includes(slug));
      });
      if (chip) choose(chip, true);
    };
    window.addEventListener('hashchange', fromHash);

    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        expanded = !expanded;
        apply(true);
        if (expanded) {
          var rest = items.filter(function (li) { return !li.hasAttribute('data-featured'); });
          var next = rest[initial] && rest[initial].querySelector('a');
          if (next) next.focus({ preventScroll: false });
        } else {
          moreBtn.scrollIntoView({ block: 'center' });
        }
      });
    }
    apply(false);
    fromHash();
  }

  // ----- Copy email -----
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    var text = btn.getAttribute('data-copy');
    var label = btn.querySelector('.copy-label');
    var statusEl = document.getElementById(btn.getAttribute('data-status') || '');
    var original = label ? label.textContent : '';
    var done = function (ok) {
      if (label) label.textContent = ok ? 'Copied' : original;
      if (statusEl) statusEl.textContent = ok ? 'Email address copied.' : 'Copy failed. The address is ' + text + '.';
      window.setTimeout(function () {
        if (label) label.textContent = original;
        if (statusEl) statusEl.textContent = '';
      }, 2600);
    };
    btn.addEventListener('click', function () {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
      } else { fallback(); }
    });
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
  });
})();
