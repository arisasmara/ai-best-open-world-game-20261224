// Keyboard, mouse and touch, folded into one small state object.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this.touchMove = { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0 };
    this.touchButtons = { interact: false, attack: false, sprint: false };
    this.usingTouch = false;
    this.zoomDelta = 0;
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));
    canvas.addEventListener('mousemove', (event) => {
      this.mouse.x = event.clientX;
      this.mouse.y = event.clientY;
    });
    canvas.addEventListener('mousedown', (event) => {
      this.mouse.x = event.clientX;
      this.mouse.y = event.clientY;
      this.mouse.down = true;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('wheel', (event) => {
      this.zoomDelta += event.deltaY < 0 ? 0.08 : -0.08;
    }, { passive: true });
    canvas.addEventListener('touchstart', (event) => this.onTouchStart(event), { passive: false });
    canvas.addEventListener('touchmove', (event) => this.onTouchMove(event), { passive: false });
    canvas.addEventListener('touchend', (event) => this.onTouchEnd(event), { passive: false });
    canvas.addEventListener('touchcancel', (event) => this.onTouchEnd(event), { passive: false });
  }
  onTouchStart(event) {
    event.preventDefault();
    this.usingTouch = true;
    for (const touch of event.changedTouches) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (touch.clientX < w * 0.45 && this.touchMove.id === null) {
        this.touchMove = { x: 0, y: 0, active: true, id: touch.identifier, ox: touch.clientX, oy: touch.clientY };
      } else if (touch.clientX > w - 110 && touch.clientY > h - 210) {
        this.touchButtons.attack = true;
        this.pressed.add(' ');
      } else if (touch.clientX > w - 220 && touch.clientY > h - 140) {
        this.touchButtons.interact = true;
        this.pressed.add('e');
      } else if (touch.clientX > w - 110 && touch.clientY > h - 320) {
        this.touchButtons.sprint = true;
      } else {
        this.mouse.x = touch.clientX;
        this.mouse.y = touch.clientY;
        this.mouse.clicked = true;
      }
    }
  }
  onTouchMove(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      if (touch.identifier !== this.touchMove.id) continue;
      const dx = touch.clientX - this.touchMove.ox;
      const dy = touch.clientY - this.touchMove.oy;
      const len = Math.hypot(dx, dy) || 1;
      const mag = Math.min(1, len / 55);
      this.touchMove.x = (dx / len) * mag;
      this.touchMove.y = (dy / len) * mag;
    }
  }
  onTouchEnd(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      if (touch.identifier === this.touchMove.id) {
        this.touchMove = { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0 };
      }
    }
    this.touchButtons = { interact: false, attack: false, sprint: false };
  }
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x === 0 && y === 0 && this.touchMove.active) {
      x = this.touchMove.x;
      y = this.touchMove.y;
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }
  sprinting() {
    return this.keys.has('shift') || this.touchButtons.sprint;
  }
  wasPressed(key) { return this.pressed.has(key); }
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.zoomDelta = 0;
  }
}
