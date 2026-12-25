// The cabin: which floor it is on, whether there is a network there, and the episode that plays through all of it.
const $ = (s, el = document) => el.querySelector(s), all = (s, el = document) => [...el.querySelectorAll(s)]
const cabin = $('.cabin'), floors = all('.floor'), still = matchMedia('(prefers-reduced-motion: reduce)')
const [loadedBar, playedBar] = all('.track b')
let played = 14, loaded = 34, isPlaying = true, isOnline = true, floor = floors[0], last = 0

function look() {
  const box = cabin.getBoundingClientRect(), middle = box.top + box.height / 2
  const isDocked = getComputedStyle(cabin).position === 'static'
  const line = isDocked ? innerHeight * .45 : middle
  floor = floors.find(f => f.getBoundingClientRect().bottom > line) ?? floors.at(-1)
  const { top, bottom } = floor.getBoundingClientRect()
  // Between two floors: near the slab above or below. Nothing is above the first and below the last.
  const gap = Math.min(floor === floors[0] ? 1e9 : line - top, floor === floors.at(-1) ? 1e9 : bottom - line)
  isOnline = gap > (isDocked ? 110 : 190)
  $('.level').textContent = floor.dataset.floor
  cabin.classList.toggle('offline', !isOnline)
  const isLast = floor === floors.at(-1)
  $('.ride').setAttribute('aria-label', isLast ? 'Наверх' : 'На этаж ниже')
  $('.ride svg').style.transform = isLast ? 'rotate(180deg)' : ''
}

function say() {
  const text = !isPlaying ? 'Пауза'
    : played >= loaded && !isOnline ? 'Ждёт сеть и продолжит сам'
    : !isOnline ? 'Сети нет, выпуск играет'
    : loaded < 100 ? 'Играет и загружается' : 'Выпуск загружен'
  const state = $('.state')
  if (state.textContent !== text) state.textContent = text
  loadedBar.style.width = loaded + '%'
  playedBar.style.width = played + '%'
}

function tick(now) {
  const step = Math.min((now - last) / 1000, .1)
  last = now
  if (isOnline) loaded = Math.min(100, loaded + step * 3)
  if (isPlaying) played = Math.min(loaded, played + step * .8)
  // The next episode
  if (played >= 100) [played, loaded] = [0, 12]
  say()
  requestAnimationFrame(tick)
}

function ride() {
  const next = floors[floors.indexOf(floor) + 1] ?? floors[0]
  next.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' })
}

addEventListener('scroll', look, { passive: true })
addEventListener('resize', look)
$('.ride').addEventListener('click', ride)
$('.go').addEventListener('click', ride)
$('.toggle').addEventListener('click', event => {
  isPlaying = !isPlaying
  cabin.classList.toggle('paused', !isPlaying)
  event.currentTarget.setAttribute('aria-label', isPlaying ? 'Пауза' : 'Слушать')
  say()
})
look()
say()
requestAnimationFrame(now => { last = now; tick(now) })

// A press on a phrase
const lines = all('.lines button')
for (const line of lines) line.addEventListener('click', () => {
  for (const other of lines) other.toggleAttribute('aria-current', other === line)
  if (!isPlaying) $('.toggle').click()
})

// Themes
for (const input of all('.themes input')) input.addEventListener('change', () => {
  $('.look').style.setProperty('--wall', input.dataset.wall)
  for (const shot of all('.stack > *')) shot.classList.toggle('on', shot.dataset.theme === input.value)
})
