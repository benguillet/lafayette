importScripts('three.js','play.js')
self.onmessage = ({data: surfaces}) => {
      const context = surfaces.canvas.getContext('webgl2', {
        alpha: true, depth: true, stencil: true, powerPreference: 'high-performance'
      })
      if (!context) {
        self.postMessage({failed:'Background WebGL 2 is unavailable'})
        return
      }
      self.onmessage = ({data}) => {
        runGame({...surfaces,...data}).then(draw => {
          self.onmessage = async e => {
            try {
              self.postMessage(await draw(e.data))
            } catch (error) {
              self.postMessage({failed:error.message,trace:error.stack})
            }
          }
          self.postMessage({ready:true})
        }).catch(err => self.postMessage({failed:err.message}))
      }
      self.postMessage({needsArt:true})
    }
