export class Replay {
  constructor(result, n) {
    this.result = result;
    this.position = 0;
    this.state = new Uint8Array(n);
    for (const i of result.initial) this.state[i] = 1;
    this.discovered = result.initial.length;
  }
  get done() {
    return this.position === this.result.expanded;
  }
  step(count = 1) {
    while (count-- > 0 && !this.done) {
      const { at, added } = this.result.events[this.position++];
      this.state[at] = 2;
      for (const i of added) this.state[i] = 1;
      this.discovered += added.length;
    }
  }
}
