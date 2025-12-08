项目地址：/Volumes/T7/尚阳工作室/微信小游戏/nes-miniGame
参考项目：已使用html实现的代码/Volumes/T7/尚阳工作室/微信小游戏/nes-miniGame/js/libs/indexurl.html
项目说明：本项目制作一个运行在微信小游戏，使用NES模拟器实现NES游戏的运行。


微信播放流式音频的例子：
const audioCtx = wx.createWebAudioContext()

const loadAudio = (url) => {
  return new Promise((resolve, reject) => {
    wx.request({
      url,
      responseType: 'arraybuffer',
      success: res => {
        console.log('res.data', res.data)
        audioCtx.decodeAudioData(res.data, buffer => {
          resolve(buffer)
        }, err => {
          console.error('decodeAudioData fail', err)
          reject()
        })
      },
      fail: res => {
        console.error('request fail', res)
        reject()
      }
    })
  })
}

const play = () => {
  // 需要自行替换链接
  loadAudio('https://wx_test.mp3').then(buffer => {
    let source = audioCtx.createBufferSource()
    source.buffer = buffer
    source.onended = () => {
      console.log('播放结束')
    };
    source.connect(audioCtx.destination)
    source.start()
  }).catch(() => {
    console.log('fail')
  })
}

play();

wx.onShow(() => {
  audioCtx.resume(); // 当小游戏退后台回来时，恢复播放
})

wx.onAudioInterruptionEnd(function () {
  audioCtx.resume() // 当被其他事件中断播放结束后（如电话），恢复播放
})
