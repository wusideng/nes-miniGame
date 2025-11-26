/**
 * 微信小游戏 AudioContext 模拟器
 * 为不支持 Web Audio API 的环境提供兼容层
 */
console.log("微信小游戏音频适配器");
console.log("检查 AudioContext 和 webkitAudioContext");
if (typeof AudioContext !== "undefined") console.log("AudioContext: " + AudioContext);
console.log("AudioContext type: " + typeof AudioContext);
console.log("webkitAudioContext type: " + typeof webkitAudioContext);
if (typeof global !== "undefined") console.log("全局环境:", global);
// 全局 AudioContext 模拟
if (typeof AudioContext === "undefined" && typeof webkitAudioContext === "undefined") {
  console.log("创建微信小游戏 AudioContext 模拟器");

  const AudioContext = function () {
    console.log("模拟 AudioContext 实例已创建");

    this.sampleRate = 44100;
    this.destination = {};
    this.currentTime = 0;

    // 模拟 createScriptProcessor
    this.createScriptProcessor = function (bufferSize, inputChannels, outputChannels) {
      console.log("模拟 createScriptProcessor:", { bufferSize, inputChannels, outputChannels });

      return {
        connect: function (destination) {
          console.log("模拟 script processor 已连接");
          return this;
        }.bind(this),

        disconnect: function () {
          console.log("模拟 script processor 已断开");
        },

        onaudioprocess: null,
      };
    };

    // 模拟其他常用方法
    this.createGain = function () {
      return {
        gain: { value: 1 },
        connect: function () {
          return this;
        },
      };
    };

    this.createOscillator = function () {
      return {
        start: function () {},
        stop: function () {},
        connect: function () {
          return this;
        },
      };
    };

    // 定时更新当前时间
    setInterval(() => {
      this.currentTime += 0.1;
    }, 100);
  };

  if (typeof window !== "undefined") {
    window.AudioContext = AudioContext;
    window.webkitAudioContext = window.AudioContext;
  } else if (typeof global !== "undefined") {
    console.log("全局环境:", global);
    global.AudioContext = AudioContext;
    global.webkitAudioContext = global.AudioContext;
    console.log("全局环境:", global);
    console.log("AudioContext: " + AudioContext);
  }
}

/**
 * 微信小游戏音频适配器
 */
class WeChatAudio {
  constructor() {
    this.sampleRate = 44100;
    this.bufferSize = 4096;
    this.buffer = new Float32Array(this.bufferSize);
    this.bufferIndex = 0;

    // 初始化微信音频上下文
    this.initWeChatAudio();
  }

  initWeChatAudio() {
    try {
      if (typeof wx !== "undefined" && wx.createInnerAudioContext) {
        this.audioContext = wx.createInnerAudioContext();
        this.setupWeChatEvents();
        console.log("微信音频上下文初始化成功");
      } else {
        console.warn("wx.createInnerAudioContext 不可用，使用模拟模式");
        this.setupMockAudio();
      }
    } catch (error) {
      console.error("微信音频初始化失败:", error);
      this.setupMockAudio();
    }
  }

  setupWeChatEvents() {
    const ctx = this.audioContext;

    ctx.onPlay(() => console.log("音频开始播放"));
    ctx.onPause(() => console.log("音频已暂停"));
    ctx.onStop(() => console.log("音频已停止"));
    ctx.onError((e) => console.error("音频错误:", e.errMsg));
    ctx.onEnded(() => console.log("音频播放结束"));
  }

  setupMockAudio() {
    console.log("设置模拟音频环境");
    // 模拟音频处理逻辑
  }

  // 推送音频样本
  push(sample) {
    if (this.bufferIndex < this.bufferSize) {
      this.buffer[this.bufferIndex++] = sample;
    }

    if (this.bufferIndex >= this.bufferSize) {
      this.processAudioBuffer();
      this.bufferIndex = 0;
    }
  }

  processAudioBuffer() {
    console.log("处理音频缓冲区:", this.buffer.length, "个样本");

    // 在实际实现中，这里会将音频数据发送到微信音频系统
    if (this.audioContext) {
      // 模拟音频播放
      console.log("模拟音频播放");
    }
  }

  // 开始播放
  play() {
    if (this.audioContext) {
      this.audioContext.play();
    }
  }

  // 停止播放
  stop() {
    if (this.audioContext) {
      this.audioContext.stop();
    }
  }

  // 设置音量
  setVolume(volume) {
    if (this.audioContext) {
      this.audioContext.volume = Math.max(0, Math.min(1, volume));
    }
  }
}

// 导出模块
export { WeChatAudio };

// 全局可用
if (typeof window !== "undefined") {
  window.WeChatAudio = WeChatAudio;
}
