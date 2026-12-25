;(function () {
  var view = document.getElementById('first-view')
  if (!view || window.ReactNativeWebView || /[?&](mock|theme)\b/.test(location.search)) return
  try {
    if (localStorage.getItem('push-web-session')) return
  } catch (error) {
    return
  }
  view.replaceWith(view.content)
})()
