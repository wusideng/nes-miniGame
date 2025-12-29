// import NesJs from "./libs/nes"; // 导入NES模拟器
import NesJs from "./core/index"; // 导入NES模拟器
import XiaobawangPad from "./internal/XiaobawangPad";

// NES 游戏配置
const NES_GAME_URL = "https://sdy.visualstreet.cn/wxgame/Double%20Dragon3.nes";
var canvas = null;
var ctx = null;

/**
 * 游戏主函数 - 支持自研游戏和NES游戏
 */
export default class Main {
  constructor() {
    canvas = wx.createCanvas(); // 创建Canvas画布
    ctx = canvas.getContext("2d"); // 获取canvas的2D绘图上下文
    // 开始游戏
    this.start();
  }

  /**
   * 加载并运行NES游戏
   */
  async loadNESGame() {
    try {
      // 显示加载提示
      console.log("Loading NES game from:", NES_GAME_URL);
      const that = this; // 保存this引用
      wx.request({
        url: NES_GAME_URL,
        responseType: "arraybuffer",
        success(res) {
          console.log("loading NES game success:", res);
          that.runNESGame(res.data);
        },
        fail(error) {
          console.error("Error loading NES game:", error);
        },
        complete(msg) {
          // 加载完成
          console.log("NES game loaded:", msg);
        },
      });
    } catch (error) {
      console.error("Error loading NES game:", error);
      // 失败时切换回射击游戏
      this.switchMode("shooter");
    }
  }

  /**
   * 运行NES游戏
   */
  runNESGame(buffer) {
    console.log("Running NES game...");
    try {
      // 创建ROM
      const rom = new NesJs.Rom(buffer);

      // 创建NES实例
      this.nes = new NesJs.Nes();
      this.nes.setRom(rom);
      // 设置显示到Canvas（保持NES标准256x240）
      this.nes.setDisplay(new NesJs.Display(canvas));

      console.log("NES standard display set (256x240)");

      // 设置音频
      try {
        console.log("Setting up audio...");
        this.nes.setAudio(new NesJs.Audio());
      } catch (e) {
        console.log("Audio not supported:", e.message);
      }

      // 启动NES
      this.nes.bootup();

      // 创建小霸王手柄实例（单Canvas模式）
      // ABA/BAB节奏检测相关变量
      const HOLD_TOLERANCE = 90; // ms，输入保持宽容时间
      const RAPID_WINDOW = 200; // ms，快速交替检测窗口
      const sequence = []; // 按键序列记录
      let lastAUpTime = 0;
      let lastBUpTime = 0;

      this.xiaobawangPad = new XiaobawangPad(canvas, (key, pressed) => {
        const BUTTONS = {
          A: 0,
          B: 1,
          SELECT: 2,
          START: 3,
          U: 4,
          D: 5,
          L: 6,
          R: 7,
        };

        console.log("XiaobawangPad key event:", key, pressed);
        const now = Date.now();

        // 记录按键序列用于节奏检测（只记录AB键的按下事件）
        if (pressed && (key === "A" || key === "B" || key === "AB")) {
          const recordKey = key === "AB" ? "AB" : key; // AB组合键记录为"AB"
          sequence.push({ key: recordKey, time: now });

          // 只保留最近200ms内的记录
          while (sequence.length > 0 && now - sequence[0].time > RAPID_WINDOW) {
            sequence.shift();
          }
        }

        // 处理按键释放事件，更新最后释放时间
        if (!pressed) {
          if (key === "A") lastAUpTime = now;
          if (key === "B") lastBUpTime = now;
        }

        // 输入保持宽容检测
        const canAcceptA = pressed && key === "A" ? now - lastAUpTime < HOLD_TOLERANCE : false;
        const canAcceptB = pressed && key === "B" ? now - lastBUpTime < HOLD_TOLERANCE : false;

        // 处理AB组合键
        if (key === "AB") {
          if (pressed) {
            this.nes.pad1.pressButton(BUTTONS["A"]);
            this.nes.pad1.pressButton(BUTTONS["B"]);
          } else {
            this.nes.pad1.releaseButton(BUTTONS["A"]);
            this.nes.pad1.releaseButton(BUTTONS["B"]);
          }
        }
        // 处理单个按键（包含输入保持宽容）
        else if (BUTTONS[key] !== undefined) {
          if (pressed) {
            // 检查是否需要触发快速交替模式
            if (this.isRapidAlternate(sequence, key)) {
              console.log("Rapid alternate detected! Forcing pulse for:", key);
              this.forceButtonPulse(BUTTONS[key]);
            } else if (canAcceptA && key === "A") {
              console.log("A key accepted with hold tolerance");
              this.nes.pad1.pressButton(BUTTONS[key]);
            } else if (canAcceptB && key === "B") {
              console.log("B key accepted with hold tolerance");
              this.nes.pad1.pressButton(BUTTONS[key]);
            } else {
              this.nes.pad1.pressButton(BUTTONS[key]);
            }
          } else {
            this.nes.pad1.releaseButton(BUTTONS[key]);
          }
        }
      });

      // 添加快速交替检测方法
      this.isRapidAlternate = (seq, currentKey) => {
        if (seq.length < 3) return false;

        const lastThree = seq.slice(-3);
        const keys = lastThree.map((item) => item.key);

        // 检测ABA或BAB模式：A-B-A 或 B-A-B
        const isABA = keys[0] === "A" && keys[1] === "B" && keys[2] === "A" && currentKey === "A";
        const isBAB = keys[0] === "B" && keys[1] === "A" && keys[2] === "B" && currentKey === "B";

        // 检查时间间隔是否在合理范围内（快速交替）
        const timeDiff1 = lastThree[2].time - lastThree[1].time;
        const timeDiff2 = lastThree[1].time - lastThree[0].time;

        return (isABA || isBAB) && timeDiff1 < 150 && timeDiff2 < 150;
      };

      // 添加强制按钮脉冲方法
      this.forceButtonPulse = (buttonCode) => {
        this.nes.pad1.pressButton(buttonCode);
        // 短暂延迟后释放，模拟脉冲
        setTimeout(() => {
          this.nes.pad1.releaseButton(buttonCode);
        }, 50);
      };

      // 开始运行
      this.nes.run();

      // 在游戏循环中处理缩放和手柄绘制
      const originalRun = this.nes.run;
      this.nes.run = () => {
        // 先清除整个Canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 运行原始NES循环
        originalRun.call(this.nes);

        // 缩放游戏画面到256x180区域
        ctx.save();
        const scale = 180 / 240;
        const scaledWidth = 256 * scale;
        const offsetX = (256 - scaledWidth) / 2;

        ctx.translate(offsetX, 0);
        ctx.scale(scale, scale);

        // 重新绘制NES画面（现在会绘制到缩放后的区域）
        if (this.nes.ppu.display) {
          this.nes.ppu.display.updateScreen();
        }

        ctx.restore();

        // 绘制小霸王手柄（在180-240区域）
        if (this.xiaobawangPad) {
          this.xiaobawangPad.draw();
        }
      };

      // 初始运行一次以设置画面
      this.nes.run();

      console.log("NES game started successfully with XiaobawangPad (Single Canvas)");
    } catch (e) {
      console.error("Error running NES game:", e);
    }
  }

  /**
   * 开始或重启游戏
   */
  start() {
    this.loadNESGame();
    // this.loadNESControl();
  }
}
