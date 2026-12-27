// Single-file edition. Only the exact host and two known entry points can select the upstream.
// Before deployment, verify that this is still the primary GitHub Pages hostname.
const HOST = 'ihateit.for-nobody.com';
const SOURCE = 'https://lab.for-nobody.com/ihateit/';
const MARK = '<meta name="application-name" content="ihateit-city-v10">';
const error = (status, extra={}) => new Response(null, {
  status, headers: {'Cache-Control':'no-store',...extra}
});
export default {
  async fetch(request) {
    const u=new URL(request.url);
    if(u.host!==HOST)return error(404);
    if(request.method!=='GET' && request.method!=='HEAD')return error(405,{'Allow':'GET, HEAD'});
    if(u.pathname!=='/' && u.pathname!=='/index.html')return error(404);
    if(u.protocol!=='https:' || u.pathname!=='/'){
      return Response.redirect('https://'+HOST+'/'+u.search,308);
    }
    try {
      // Use a fresh request. No browser Cookie, Authorization, Referer or query at the origin.
      // GET even for HEAD to verify that a soft 404 or blog homepage never masquerades as the app.
      const result=await fetch(SOURCE,{method:'GET',redirect:'manual',headers:{Accept:'text/html'}});
      if(result.status!==200 || !/^text\/html(?:\s*;|$)/i.test(result.headers.get('Content-Type')||'')){
        return error(502);
      }
      const body=await result.arrayBuffer();
      if(!new TextDecoder().decode(body.slice(0,2048)).includes(MARK))return error(502);
      return new Response(request.method==='HEAD'?null:body,{headers:{
        'Content-Type':'text/html; charset=utf-8',
        'Cache-Control':'public, max-age=0, must-revalidate, no-transform',
        'Referrer-Policy':'no-referrer',
        'X-Content-Type-Options':'nosniff',
        'X-Robots-Tag':'index, follow'
      }});
    }catch{return error(502)}
  }
};
