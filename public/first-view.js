;(function () {
  var view = document.getElementById('first-view')
  if (!view || window.ReactNativeWebView || /[?&](mock|theme)\b/.test(location.search)) return
  try {
    if (localStorage.getItem('push-web-session')) return
  } catch (error) {
    return
  }
  view.replaceWith(view.content)

  var first = document.getElementById('first')
  first.querySelectorAll('[data-press="share"]').forEach(function (button) {
    button.setAttribute('aria-disabled', 'true')
  })
  var kept
  var keep = function (event) {
    var button = event.target.closest('[data-press]')
    if (button && button.dataset.press !== 'share') kept = button.dataset.press
    else if (event.target.closest('a')) kept = null
  }
  var drop = function () {
    kept = null
  }
  document.addEventListener('click', keep, true)
  document.addEventListener('submit', drop, true)
  window.addEventListener('pagehide', drop)
  new MutationObserver(function (changes, observer) {
    if (first.isConnected) return
    observer.disconnect()
    document.removeEventListener('click', keep, true)
    var button = kept && document.querySelector('#root [data-press="' + kept + '"]')
    if (button) button.click()
  }).observe(document.body, { childList: true })
})()
