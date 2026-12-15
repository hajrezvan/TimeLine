(() => {
  const request = data => window.webkit.messageHandlers.desktop.postMessage(data)
  const original = window.fetch.bind(window)
  window.fetch = async (url, options = {}) => {
    if (url !== '/data' && url !== '/folder') return original(url, options)
    const op = url === '/folder' ? 'folder' : options.method === 'POST' ? 'save' : 'load'
    try {
      return new Response(await request({op, body: options.body || ''}), {headers: {'Content-Type':'application/json'}})
    } catch (error) {
      return new Response('null', {status: String(error).includes('conflict') ? 409 : 500})
    }
  }
  window.macExport = (name, body) => request({op:'export',name,body}).catch(()=>alert('ذخیرهٔ فایل انجام نشد.'))
})()
