# NES MiniGame - 微信小游戏版NES模拟器

## 项目概述

一个基于微信小游戏环境的NES模拟器实现，支持运行经典NES游戏ROM。

## 功能特性

- ✅ 游戏ROM加载与解析
- ✅ 完整的CPU/PPU/APU 
- ✅ 触摸控制支持
- ✅ 音频播放支持

## 已知限制

- 微信小游戏环境不支持Web Audio API的全部功能
- 部分音频特性可能需要特定实现
- 性能取决于设备硬件

## 开发指南

1. 核心模拟器代码位于`/js/core/`
2. 主入口点为`/js/main.js`
3. 调试日志通过`console.log`输出

## 贡献


## 音频实现方案
https://developer.mozilla.org/zh-CN/docs/Web/API/BaseAudioContext/createScriptProcessor
https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletNode
https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Audio_API/Using_Web_Audio_API