# -*- coding: utf-8 -*-
import json, pathlib, re, base64

root = pathlib.Path(__file__).parent
html = (root / 'index.src.html').read_text(encoding='utf-8')
css = (root / 'christmas.css').read_text(encoding='utf-8')

# 内联花体字体（单文件离线可用）
_font = root / 'fonts' / 'DancingScript.woff2'
if _font.exists():
    _b64 = base64.b64encode(_font.read_bytes()).decode('ascii')
    css = css.replace('fonts/DancingScript.woff2',
                      'data:font/woff2;base64,' + _b64)
js = (root / 'dist/app.js').read_text(encoding='utf-8')
cfg = json.loads((root / 'custom-config.json').read_text(encoding='utf-8'))

# 1) title
html = html.replace(
    '<title>拾光圣诞 · 手势粒子树</title>',
    '<title>冬日圣诞 · Merry Christmas</title>'
)

# 2) inline CSS
html = re.sub(
    r'<link rel="stylesheet" href="/christmas\.css[^"]*">',
    '<style>\n' + css.replace('</style', '<\\/style') + '\n</style>',
    html, count=1
)

# 3) remove importmap (three is bundled)
html = re.sub(r'<script type="importmap">.*?</script>\s*', '', html, count=1, flags=re.S)

# 4) replace blessing headline
old_h1 = '<h1>把回忆，<br>藏进一树星光。</h1>'
new_h1 = ('<h1><span class="greeting-en">Merry<br>Christmas</span>'
          '<span class="greeting-sub">方块江的粉丝们</span></h1>')
assert old_h1 in html, 'h1 not found'
html = html.replace(old_h1, new_h1)

# extra style for the Chinese greeting line
html = html.replace(
    '</style>',
    '.greeting-sub{display:block;font-size:.6em;letter-spacing:10px;'
    'color:#cdd9f2;margin-top:10px;text-shadow:0 2px 22px #02060f}'
    '@media(max-width:760px){.greeting-sub{letter-spacing:5px;margin-top:6px}}'
    '</style>',
    1
)

# 5) fetch/XHR fallback for custom-config.json when opened via file://
cfg_json = json.dumps(cfg, ensure_ascii=False)
patch = '''<script>
(function(){
  var CFG = __CFG__;
  function isCfg(u){ return /custom-config\\.json/i.test(String(u||'')); }
  function cfgBody(){ return JSON.stringify(CFG); }
  var of = window.fetch;
  if (of) {
    window.fetch = function(input, init){
      var url = (typeof input === 'string') ? input : (input && input.url) || '';
      if (isCfg(url)) {
        return Promise.resolve(new Response(cfgBody(), {status:200,
          headers:{'Content-Type':'application/json'}}));
      }
      return of.apply(this, arguments);
    };
  }
  var XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(m,u){ this.__u=u; return XO.apply(this,arguments); };
  XMLHttpRequest.prototype.send = function(){
    if (isCfg(this.__u)) {
      var body = cfgBody();
      try {
        Object.defineProperty(this,'status',{value:200});
        Object.defineProperty(this,'responseText',{value:body});
        Object.defineProperty(this,'response',{value:body});
      } catch(e){}
      var self=this;
      setTimeout(function(){
        if (typeof self.onreadystatechange==='function') self.onreadystatechange();
        if (typeof self.onload==='function') self.onload();
      },0);
      return;
    }
    return XS.apply(this,arguments);
  };
})();
</script>
'''.replace('__CFG__', cfg_json)

# 6) inline bundled app
js_safe = js.replace('</script', '<\\/script')
app_tag = '<script type="module">\n' + js_safe + '\n</script>'
html = html.replace('<script type="module" src="/app.bundle.js"></script>',
                    patch + '\n' + app_tag)

# 7) inline custom effects (nebula / fireworks / top star)
fx = (root / 'effects.js').read_text(encoding='utf-8')
fx_safe = fx.replace('</script', '<\\/script')
html = html.replace('</body>',
                    '<script>\n' + fx_safe + '\n</script>\n</body>')

# 输出到仓库根目录的 index.html（src 的上一级）
out = root.parent / 'index.html'
out.write_text(html, encoding='utf-8')
print('written', out, len(html), 'bytes')
