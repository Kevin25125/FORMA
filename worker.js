export default {
  async fetch(request, env) {
    const cors = {'access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-app-code','access-control-allow-methods':'POST,OPTIONS'};
    const send = (body, status = 200) => Response.json(body, {status, headers: cors});
    if (request.method === 'OPTIONS') return new Response(null, {headers: cors});
    if (request.method !== 'POST') return send({error:'FORMA connector is running'}, 405);
    if (!env.APP_CODE || request.headers.get('x-app-code') !== env.APP_CODE) return send({error:'Wrong app passcode'}, 401);
    try {
      const {prompt, image} = await request.json();
      if (typeof prompt !== 'string' || prompt.length > 6000 || (image && image.length > 4000000)) return send({error:'Request too large'}, 413);
      const content = [{type:'text', text:prompt}];
      if (image) content.unshift({type:'image', source:{type:'base64', media_type:'image/jpeg', data:image}});
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method:'POST',
        headers:{'content-type':'application/json','x-api-key':env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},
        body:JSON.stringify({model:'claude-sonnet-5-6', max_tokens:4000, messages:[{role:'user', content}]})
      });
      const data = await res.json();
      if (!res.ok) return send({error: data.error?.message || 'AI service error'}, 502);
      return send({text: data.content.filter(b => b.type === 'text').map(b => b.text).join('')});
    } catch (e) {
      return send({error:'Could not process the request'}, 400);
    }
  }
};
