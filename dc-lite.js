/* Small runtime for the static mock-up: renders <template id="dc"> with {{holes}}, <sc-if>, <sc-for> and event bindings. */
(function () {
  class DCLogic {
    constructor() { this.props = {}; this.state = {}; }
    setState(patch) { this.state = Object.assign({}, this.state, typeof patch === 'function' ? patch(this.state) : patch); render(); }
    forceUpdate() { render(); }
  }
  window.DCLogic = DCLogic;
  var tpl, inst, root;
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g, WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;
  function look(path, scope) {
    if (path === 'true') return true; if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var v = scope; path.split('.').forEach(function (k) { v = v == null ? undefined : v[k]; });
    return v;
  }
  function interp(s, scope) { return s.replace(HOLE, function (_, p) { var v = look(p, scope); return v == null ? '' : String(v); }); }
  function proc(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.tagName.toLowerCase();
    if (tag === 'sc-if') {
      var m = (node.getAttribute('value') || '').match(WHOLE);
      if (m && look(m[1], scope)) node.childNodes.forEach(function (c) { proc(c, scope, out); });
      return;
    }
    if (tag === 'sc-for') {
      var lm = (node.getAttribute('list') || '').match(WHOLE), as = node.getAttribute('as') || 'item';
      var list = lm ? look(lm[1], scope) : [];
      (list || []).forEach(function (it, i) {
        var s = Object.create(scope); s[as] = it; s.$index = i;
        node.childNodes.forEach(function (c) { proc(c, s, out); });
      });
      return;
    }
    var el = document.createElement(tag);
    Array.prototype.forEach.call(node.attributes, function (a) {
      var name = a.name, val = a.value, w = val.match(WHOLE);
      if (name.indexOf('hint-') === 0) return;
      if (w && name.indexOf('on') === 0) {
        var fn = look(w[1], scope);
        var ev = name.slice(2).toLowerCase();
        if (typeof fn === 'function') el.addEventListener(ev, function (e) { fn(e); });
        return;
      }
      if (w && (name === 'checked' || name === 'disabled' || name === 'selected')) { if (look(w[1], scope)) el.setAttribute(name, ''); el[name] = !!look(w[1], scope); return; }
      el.setAttribute(name, interp(val, scope));
    });
    node.childNodes.forEach(function (c) { proc(c, scope, el); });
    out.appendChild(el);
  }
  function render() {
    var keep = {};
    root.querySelectorAll('input[id],textarea[id]').forEach(function (i) { if (i.type !== 'checkbox') keep[i.id] = i.value; });
    var y = window.scrollY;
    var vals = inst.renderVals() || {};
    var frag = document.createDocumentFragment();
    tpl.content.childNodes.forEach(function (c) { proc(c, vals, frag); });
    root.replaceChildren(frag);
    Object.keys(keep).forEach(function (id) { var i = document.getElementById(id); if (i) i.value = keep[id]; });
    window.scrollTo(0, y);
  }
  function boot() {
    tpl = document.getElementById('dc'); root = document.getElementById('root');
    var src = document.querySelector('script[type="text/x-dc"]').textContent;
    var Component = new Function('DCLogic', src + '\nreturn Component;')(DCLogic);
    inst = new Component(); inst.props = inst.props || {}; inst.state = inst.state || {};
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
