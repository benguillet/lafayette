const useWorker = self===top && !['about:','data:','blob:'].includes(location.protocol) && window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen
const progressive=!!(window.DecompressionStream && window.OffscreenCanvas && window.structuredClone)
async function inflate(launchData) {
  const zipped = new Blob([bytes64(launchData.arrival)]).stream()
  delete launchData.arrival
  return new Response(zipped.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function previewBitmap(url) {
  if (!self.createImageBitmap) return null
  try {
    return await bitmapFromURL(url)
  } catch (error) {
    if (error.name !== 'InvalidStateError' && error.name !== 'NotSupportedError') throw error
    return null
  }
}
const fileSize = 46424645
const transfer = {
  firstScriptMs: Math.round(performance.now()),
  firstBlockMs: null,
  fileReadyMs: null,
  earlyReadyMs: null,
  largestGapMs: 0,
  viewer: self !== top,
  payloadBytes: fileSize,
}
let bytesRead = 0
let lastActivity = performance.now()
let lastLabel = -Infinity
let pendingLabel
let lastBlockTask
let recoveryFrom = 32
let fileComplete = false
let loadingFinished = false
let loadingFailed = false
let cityArt
const element = (id) => document.getElementById(id)
const retry = () => {
  if ((self !== top && location.protocol === 'file:') || location.protocol === 'about:') {
    showProblem('Close this tab and open the file again.')
    return
  }
  location.reload()
}
element('retry').onclick = retry
element('retryEarly').onclick = retry
element('help').hidden = true

function fileProgress(value, task) {
  if (loadingFinished || loadingFailed) return
  lastActivity = performance.now()
  if (!element('recovery').hidden) element('problem').textContent = ''
  element('recovery').hidden = true
  element('retryEarly').hidden = true
  const track = element('track')
  const percent = Math.max(+track.getAttribute('aria-valuenow'), value)
  track.setAttribute('aria-valuenow', percent)
  track.setAttribute('aria-valuetext', task + ' · ' + percent + '%')
  document.documentElement.style.setProperty('--loaded', percent + '%')
  for (const id of ['percent', 'taskPercent']) element(id).textContent = percent + '%'
  for (const id of ['load', 'taskName']) element(id).textContent = task
  if (percent === 100) {
    loadingFinished = true
    clearInterval(progressClock)
  }
}
function showLoading(value, task) {
  if (!fileComplete) return
  fileProgress(recoveryFrom + Math.floor(((100 - recoveryFrom) * value) / 100), task)
}
function showProblem(message) {
  element('recovery').hidden = false
  element('problem').textContent = message
  element('retryEarly').hidden = false
  element('taskName').textContent = message
}
function launchError(error, label = 'Graphics stopped') {
  if (loadingFinished || loadingFailed) return
  loadingFailed = true
  clearInterval(progressClock)
  element('intro').classList.add('failed')
  element('load').textContent = label
  const message = error?.message || 'Try opening the downloaded game in Chrome.'
  showProblem(
    /creat.*WebGL context/i.test(message)
      ? 'WebGL 2 could not start. Check browser graphics acceleration.'
      : message,
  )
  console.error(error)
}
function checkTransfer() {
  if (loadingFinished || loadingFailed) return
  const wait = Math.floor((performance.now() - lastActivity) / 1000)
  if (wait < 8) return
  showProblem((fileComplete ? 'Waiting for graphics' : 'Waiting for file data') + ' · ' + wait + ' s')
}
const progressClock = setInterval(checkTransfer, 1000)
addEventListener('error', (e) => {
  if (e.message) launchError(e.error || new Error(e.message))
})
addEventListener('unhandledrejection', (e) => launchError(e.reason))
function readBlock(task, amount) {
  const time = Math.round(performance.now())
  if (transfer.firstBlockMs === null) transfer.firstBlockMs = time
  transfer.largestGapMs = Math.max(
    transfer.largestGapMs,
    time - (readBlock.previous ?? transfer.firstScriptMs),
  )
  readBlock.previous = time
  bytesRead += amount
  lastActivity = performance.now()
  lastBlockTask = task
  clearTimeout(pendingLabel)
  if (lastActivity - lastLabel >= 50 || bytesRead === fileSize) reportTransfer(task)
  else pendingLabel = setTimeout(() => reportTransfer(task), 50)
}
function reportTransfer(task) {
  if (fileComplete) return
  lastLabel = performance.now()
  const received = (bytesRead / 1000000).toFixed(1)
  const total = (fileSize / 1000000).toFixed(1)
  fileProgress(2 + Math.floor((30 * bytesRead) / fileSize), task + ' · ' + received + ' / ' + total + ' MB')
}
const archive = {"Street":[{"path":"data/street-41a76cf689941cbb.bin","size":2369629},{"path":"data/street-54996032fcf557b7.bin","size":1289486}],"Sound":[{"path":"data/sound-dcaa9fe7ffdda3c3.bin","size":2319536},{"path":"data/sound-2979141204e39782.bin","size":963232}],"City":[{"path":"data/city-9f6376f5917bbb82.bin","size":2165484},{"path":"data/city-5cd381c2daaae62f.bin","size":2380359},{"path":"data/city-ceff580f139f3f49.bin","size":2240622},{"path":"data/city-7a857f739b9b8d16.bin","size":2299011},{"path":"data/city-c3fb1ecf288cf887.bin","size":2380460},{"path":"data/city-c9f41b44b80e328b.bin","size":2382887},{"path":"data/city-fe01ba06e07bb419.bin","size":2382870},{"path":"data/city-417008436ea3dd28.bin","size":2382822},{"path":"data/city-82234477f6dc709c.bin","size":2382856},{"path":"data/city-c40cbd94f5e63500.bin","size":2382443},{"path":"data/city-cd22fb14d05daa18.bin","size":2382481},{"path":"data/city-336ea911552cf807.bin","size":2382927},{"path":"data/city-3e3590ab415ee8dd.bin","size":2380027},{"path":"data/city-438c3bb597e23b47.bin","size":2382638},{"path":"data/city-16ab01461ea7ac22.bin","size":2382768},{"path":"data/city-66dd3136fa2fd044.bin","size":2382897},{"path":"data/city-8e2d9c0f30f5f329.bin","size":1809210}]}
async function readAsset(asset, task) {
  for (let pass = 0; ; pass++) {
    let count = 0
    const controller = new AbortController()
    let timer
    function resetTimer() {
      clearTimeout(timer)
      timer = setTimeout(() => controller.abort(), 30000)
    }
    try {
      resetTimer()
      const response = await fetch(asset.path, {
        signal: controller.signal,
        cache: pass ? 'reload' : 'default',
      })
      if (!response.ok) throw new Error(task + ' · HTTP ' + response.status)
      const reader = response.body.getReader()
      const data = new Uint8Array(asset.size)
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        resetTimer()
        if (count + value.length > data.length) throw new Error(task + ' · Unexpected file size')
        data.set(value, count)
        count += value.length
        readBlock(task, value.length)
      }
      clearTimeout(timer)
      if (count !== data.length) throw new Error(task + ' · Incomplete file')
      const decoded = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
      return await new Response(decoded).text()
    } catch (error) {
      controller.abort()
      bytesRead -= count
      if (pass >= 1) throw new Error(task + ' could not load. Check the connection and reload.', { cause: error })
      console.warn('Retrying', asset.path, error)
    } finally {
      clearTimeout(timer)
    }
  }
}

async function section(task, parts) {
  const text = []
  let next = 0
  async function download() {
    while (next < parts.length && !loadingFailed) {
      const index = next++
      text[index] = await readAsset(parts[index], task)
    }
  }
  await Promise.all(Array.from({length: Math.min(3, parts.length)}, download))
  return text.join('')
}

async function loadCity([street]) {
  const initial = JSON.parse(street)
  initial.recordings = section('Sound', archive.Sound).then(JSON.parse)
  initial.recordings.catch(error => launchError(error, 'Sound could not load'))
  if (progressive) {
    initial.preview = inflate(initial)
    initial.street = previewBitmap(initial.atlas)
    initial.flag = previewBitmap(initial.ensign)
    initial.clouds = previewBitmap(initial.media.sky)
    runGame(initial).catch(launchError)
  }
  cityArt = await section('City', archive.City)
  await initial.recordings
  clearTimeout(pendingLabel)
  if (loadingFailed) return
  if (bytesRead !== fileSize) throw new Error('Incomplete game data. Reload to try again.')
  transfer.fileReadyMs = Math.round(performance.now())
  fileComplete = true
  fileProgress(32, 'Opening city data')
  if (!progressive) {
    runGame({...initial,direct:true,art:cityArt,previewMaps:initial.media}).catch(launchError)
    cityArt = null
  }
}

fileProgress(2,'Opening High Street')
const cityReady = Promise.all([
  section('Street', archive.Street),
  new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true})),
])
  .then(loadCity).catch(error => launchError(error, 'Game data could not load'))
