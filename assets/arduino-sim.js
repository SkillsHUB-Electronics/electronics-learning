/* Arduino mini simulator for the Electronics Learning site.
   Runs the part of the Arduino language that the course teaches, in the browser:
   int/long/float/bool/char/byte (+unsigned, const), + - * / % with real 16/32-bit integer behaviour,
   if/else, for, while, do-while, break/continue, functions with parameters and return,
   Serial.begin/print/println/available/read/peek/parseInt/parseFloat, delay, millis, pinMode,
   digitalWrite/digitalRead (pin 13 = L light), analogRead (noise), random/randomSeed,
   abs/min/max/constrain/map/sq/sqrt/pow.
   Error messages are written for beginners.

   API:  ArduinoSim.compile(src) -> { ok, prog } | { ok:false, error:{ line, msg } }
         ArduinoSim.runFast(prog, opts)  -> result (for checking)
         ArduinoSim.runLive(prog, opts)  -> { stop(), send(text) } (real-time run) */
(function () {
  "use strict";

  function SimError(line, msg) { this.line = line; this.msg = msg; }

  /* ---------------- lexer ---------------- */
  var TWO = ["==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "<<", ">>"];
  var ONE = "+-*/%<>=!(){}[];,.&|^~?:";
  function lex(src) {
    var toks = [], i = 0, line = 1, n = src.length;
    while (i < n) {
      var c = src[i];
      if (c === "\n") { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") {
        var sl = line; i += 2;
        while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") line++; i++; }
        if (i >= n) throw new SimError(sl, "A comment that starts with /* is never closed with */.");
        i += 2; continue;
      }
      if (c === "#") {
        var dl = src.slice(i, src.indexOf("\n", i) < 0 ? n : src.indexOf("\n", i));
        if (/^#\s*define/.test(dl)) throw new SimError(line, "#define is not supported here. Use a const variable instead, for example: const int pin = 13;");
        while (i < n && src[i] !== "\n") i++;
        continue;
      }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
        var m = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|\d*\.?\d+(?:[eE][-+]?\d+)?\.?)([uUlLfF]*)/.exec(src.slice(i));
        var txt = m[1], suf = m[2].toLowerCase(), v, nt;
        if (/^0[xX]/.test(txt)) { v = parseInt(txt, 16); nt = "int"; }
        else if (/^0[bB]/.test(txt)) { v = parseInt(txt.slice(2), 2); nt = "int"; }
        else if (/[.eE]/.test(txt) || suf.indexOf("f") >= 0) { v = parseFloat(txt); nt = "float"; }
        else { v = parseInt(txt, 10); nt = "int"; }
        if (nt === "int") {
          if (suf.indexOf("l") >= 0 || v > 32767) nt = "long";
          if (suf.indexOf("u") >= 0) nt = nt === "long" ? "ulong" : "uint";
          if (v > 4294967295) throw new SimError(line, "The number " + txt + " is too big for the board.");
        }
        toks.push({ t: "num", v: v, nt: nt, line: line });
        i += m[0].length;
        if (/[A-Za-z_]/.test(src[i] || "")) throw new SimError(line, "A name cannot start with a number (" + txt + src[i] + "...).");
        continue;
      }
      if (c === '"') {
        var s = "", j = i + 1;
        while (j < n && src[j] !== '"') {
          if (src[j] === "\n") throw new SimError(line, "The text has no closing \" (quote mark). Every text needs a \" at the start and at the end.");
          if (src[j] === "\\") { var e = src[j + 1]; s += e === "n" ? "\n" : e === "t" ? "\t" : e === "r" ? "\r" : e; j += 2; continue; }
          s += src[j]; j++;
        }
        if (j >= n) throw new SimError(line, "The text has no closing \" (quote mark). Every text needs a \" at the start and at the end.");
        toks.push({ t: "str", v: s, line: line });
        i = j + 1; continue;
      }
      if (c === "'") {
        var cm = /^'(\\.|[^'\\])'/.exec(src.slice(i));
        if (!cm) throw new SimError(line, "A single letter must look like 'A' (one letter between two ' marks). For text use \" \".");
        var ch = cm[1].length === 2 ? ({ n: "\n", t: "\t", r: "\r", "0": "\0" }[cm[1][1]] || cm[1][1]) : cm[1];
        toks.push({ t: "num", v: ch.charCodeAt(0), nt: "char", line: line });
        i += cm[0].length; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        var id = /^[A-Za-z_]\w*/.exec(src.slice(i))[0];
        toks.push({ t: "id", v: id, line: line });
        i += id.length; continue;
      }
      var two = src.substr(i, 2);
      if (TWO.indexOf(two) >= 0) { toks.push({ t: "op", v: two, line: line }); i += 2; continue; }
      if (ONE.indexOf(c) >= 0) { toks.push({ t: "op", v: c, line: line }); i++; continue; }
      if (c === "\u201c" || c === "\u201d") throw new SimError(line, "Use straight quotes \" in code, not curly quotes “ ”.");
      throw new SimError(line, "The sign " + c + " is not allowed here.");
    }
    toks.push({ t: "eof", line: line });
    return toks;
  }

  /* ---------------- parser ---------------- */
  var TYPEWORDS = ["int", "long", "float", "double", "bool", "boolean", "char", "byte", "void", "unsigned", "signed", "const", "short", "word", "static", "volatile"];
  function Parser(toks) { this.toks = toks; this.p = 0; this.calls = {}; }
  Parser.prototype = {
    peek: function (k) { return this.toks[this.p + (k || 0)]; },
    next: function () { return this.toks[this.p++]; },
    prev: function () { return this.toks[this.p - 1] || this.toks[0]; },
    is: function (v, k) { var t = this.peek(k); return (t.t === "op" || t.t === "id") && t.v === v; },
    accept: function (v) { if (this.is(v)) { this.p++; return true; } return false; },
    expect: function (v, what) {
      if (this.accept(v)) return;
      var t = this.peek();
      if (v === ";") throw new SimError(this.prev().line, "A ; is missing at the end of this line" + (t.t !== "eof" ? " (before " + show(t) + ")." : "."));
      if (v === "}" && t.t === "eof") throw new SimError(t.line, "A } is missing at the end. Every { needs a matching }.");
      if (v === ")") throw new SimError(this.prev().line, "A ) is missing" + (what ? " " + what : "") + ". Every ( needs a matching ).");
      throw new SimError(t.line, "I expected " + v + (what ? " " + what : "") + " here, but found " + show(t) + ".");
    },
    isType: function (k) {
      var t = this.peek(k);
      return t.t === "id" && TYPEWORDS.indexOf(t.v) >= 0;
    },
    type: function () {
      var u = false, base = null, line = this.peek().line;
      while (this.isType()) {
        var w = this.next().v;
        if (w === "unsigned") u = true;
        else if (w === "const" || w === "static" || w === "volatile" || w === "signed") continue;
        else base = w;
      }
      if (!base) base = "int";
      var map = { int: "int", short: "int", long: "long", float: "float", double: "float", bool: "bool", boolean: "bool", char: "char", byte: "byte", void: "void", word: "uint" };
      var t = map[base];
      if (u && t === "int") t = "uint";
      if (u && t === "long") t = "ulong";
      if (u && t === "char") t = "byte";
      return { t: t, line: line };
    },
    program: function () {
      var globals = [], funcs = {};
      while (this.peek().t !== "eof") {
        var t = this.peek();
        if (t.t === "id" && t.v === "String") throw new SimError(t.line, "String variables are not used in this course yet. Print text directly with Serial.print(\"...\").");
        if (!this.isType()) {
          if (t.t === "id") {
            var near = suggest(t.v, TYPEWORDS);
            if (near && this.peek(1).t === "id") throw new SimError(t.line, "'" + t.v + "' is not known. Did you mean '" + near + "'? (Capital letters matter.)");
            throw new SimError(t.line, "This code must be inside setup(), loop() or another function, between its { and }.");
          }
          if (t.v === "}") throw new SimError(t.line, "There is one } too many here.");
          throw new SimError(t.line, "I did not expect " + show(t) + " here.");
        }
        var ty = this.type();
        var nm = this.next();
        if (nm.t !== "id") throw new SimError(nm.line, "A name is missing after the type " + ty.t + ".");
        if (this.is("(")) {
          this.next();
          var params = [];
          if (this.is("void") && this.is(")", 1)) this.next();
          while (!this.is(")")) {
            if (!this.isType()) throw new SimError(this.peek().line, "Each value in ( ) needs a type, for example: int n.");
            var pt = this.type(), pn = this.next();
            if (pn.t !== "id") throw new SimError(pn.line, "A name is missing for the value in ( ).");
            params.push({ type: pt.t, name: pn.v });
            if (!this.accept(",")) break;
          }
          this.expect(")", "after the values of " + nm.v);
          if (this.is(";")) { this.next(); continue; }          // prototype: ignore
          if (!this.is("{")) throw new SimError(this.prev().line, "A { is missing after " + nm.v + "(...). The code of a function goes between { and }.");
          if (funcs[nm.v]) throw new SimError(nm.line, "There are two functions called " + nm.v + ". Each function needs its own name.");
          funcs[nm.v] = { name: nm.v, ret: ty.t, params: params, body: this.block(), line: nm.line };
        } else {
          this.p--;
          globals.push(this.declRest(ty));
          this.expect(";");
        }
      }
      if (!funcs.setup) throw new SimError(1, "Your sketch needs a setup() function: void setup() { ... }");
      if (!funcs.loop) throw new SimError(1, "Your sketch needs a loop() function: void loop() { ... } (it can be empty).");
      return { globals: globals, funcs: funcs, calls: this.calls };
    },
    declRest: function (ty) {
      if (ty.t === "void") throw new SimError(ty.line, "A variable cannot have the type void.");
      var list = [];
      do {
        var nm = this.next();
        if (nm.t !== "id") throw new SimError(nm.line, "A name is missing after the type.");
        if (TYPEWORDS.indexOf(nm.v) >= 0) throw new SimError(nm.line, "'" + nm.v + "' is a special word and cannot be used as a name.");
        if (this.is("[")) throw new SimError(nm.line, "Lists (arrays) are not supported in this simulator yet.");
        var init = null;
        if (this.accept("=")) init = this.expr();
        list.push({ name: nm.v, init: init, line: nm.line });
      } while (this.accept(","));
      return { k: "decl", type: ty.t, list: list, line: ty.line };
    },
    block: function () {
      var line = this.peek().line;
      this.expect("{");
      var body = [];
      while (!this.is("}")) {
        if (this.peek().t === "eof") throw new SimError(this.peek().line, "A } is missing at the end. Every { needs a matching }.");
        body.push(this.stmt());
      }
      this.next();
      return { k: "block", body: body, line: line };
    },
    stmt: function () {
      var t = this.peek();
      if (t.t === "op" && t.v === "{") return this.block();
      if (t.t === "op" && t.v === ";") { this.next(); return { k: "empty", line: t.line }; }
      if (t.t === "id") {
        if (this.isType()) {
          var ty = this.type();
          if (this.is("(", 1) && this.peek().t === "id") throw new SimError(t.line, "A function cannot be made inside another function. Close the first one with } before you start a new one.");
          var d = this.declRest(ty); this.expect(";"); return d;
        }
        switch (t.v) {
          case "if": {
            this.next(); this.expect("(", "after if");
            var c = this.expr(); this.expect(")", "after the condition of if");
            var th = this.stmt(), el = null;
            if (this.accept("else")) el = this.stmt();
            return { k: "if", c: c, th: th, el: el, line: t.line };
          }
          case "else": throw new SimError(t.line, "This else has no if before it. Check the { } just before else.");
          case "while": {
            this.next(); this.expect("(", "after while");
            var wc = this.expr(); this.expect(")", "after the condition of while");
            return { k: "while", c: wc, body: this.stmt(), line: t.line };
          }
          case "do": {
            this.next();
            var db = this.stmt();
            if (!this.accept("while")) throw new SimError(this.peek().line, "do { ... } must end with while (condition);");
            this.expect("("); var dc = this.expr(); this.expect(")"); this.expect(";");
            return { k: "do", c: dc, body: db, line: t.line };
          }
          case "for": {
            this.next(); this.expect("(", "after for");
            var init = null, cond = null, upd = [];
            if (!this.is(";")) init = this.isType() ? this.declRest(this.type()) : { k: "expr", e: this.expr(), line: t.line };
            if (!this.is(";")) throw new SimError(t.line, "The three parts of for are separated by ; (for example: for (int i = 0; i < 5; i++)).");
            this.expect(";");
            if (!this.is(";")) cond = this.expr();
            this.expect(";");
            if (!this.is(")")) { do { upd.push(this.expr()); } while (this.accept(",")); }
            this.expect(")", "at the end of for ( ... )");
            return { k: "for", init: init, c: cond, upd: upd, body: this.stmt(), line: t.line };
          }
          case "return": {
            this.next();
            var re = this.is(";") ? null : this.expr();
            this.expect(";");
            return { k: "return", e: re, line: t.line };
          }
          case "break": this.next(); this.expect(";"); return { k: "break", line: t.line };
          case "continue": this.next(); this.expect(";"); return { k: "continue", line: t.line };
          case "switch": throw new SimError(t.line, "switch is not supported in this simulator yet. Use if / else if.");
        }
      }
      var e = this.expr();
      this.expect(";");
      return { k: "expr", e: e, line: t.line };
    },
    expr: function () { return this.assign(); },
    assign: function () {
      var left = this.ternary(), t = this.peek();
      if (t.t === "op" && ["=", "+=", "-=", "*=", "/=", "%="].indexOf(t.v) >= 0) {
        if (left.k !== "var") throw new SimError(t.line, "The left side of " + t.v + " must be a variable name.");
        this.next();
        return { k: "assign", op: t.v, name: left.name, e: this.assign(), line: t.line };
      }
      return left;
    },
    ternary: function () {
      var c = this.bin(0);
      if (this.is("?")) {
        var line = this.next().line, a = this.assign();
        this.expect(":", "in the ? : choice");
        return { k: "tern", c: c, a: a, b: this.assign(), line: line };
      }
      return c;
    },
    bin: function (lv) {
      var LEVELS = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
      if (lv >= LEVELS.length) return this.unary();
      var left = this.bin(lv + 1);
      for (;;) {
        var t = this.peek();
        if (t.t === "op" && LEVELS[lv].indexOf(t.v) >= 0) {
          this.next();
          left = { k: "bin", op: t.v, a: left, b: this.bin(lv + 1), line: t.line };
        } else return left;
      }
    },
    unary: function () {
      var t = this.peek();
      if (t.t === "op" && ["-", "+", "!", "~"].indexOf(t.v) >= 0) { this.next(); return { k: "un", op: t.v, e: this.unary(), line: t.line }; }
      if (t.t === "op" && (t.v === "++" || t.v === "--")) {
        this.next();
        var tg = this.unary();
        if (tg.k !== "var") throw new SimError(t.line, t.v + " only works on a variable.");
        return { k: "inc", op: t.v, name: tg.name, pre: true, line: t.line };
      }
      if (t.t === "op" && t.v === "(" && this.isType(1)) {
        this.next(); var ct = this.type(); this.expect(")");
        return { k: "cast", type: ct.t, e: this.unary(), line: t.line };
      }
      return this.postfix();
    },
    postfix: function () {
      var e = this.primary();
      for (;;) {
        var t = this.peek();
        if (t.t === "op" && (t.v === "++" || t.v === "--")) {
          if (e.k !== "var") throw new SimError(t.line, t.v + " only works on a variable.");
          this.next(); e = { k: "inc", op: t.v, name: e.name, pre: false, line: t.line };
        } else return e;
      }
    },
    args: function (name) {
      this.expect("(");
      var a = [];
      if (!this.is(")")) { do { a.push(this.expr()); } while (this.accept(",")); }
      this.expect(")", "after the values of " + name + "(...)");
      return a;
    },
    primary: function () {
      var t = this.next();
      if (t.t === "num") return { k: "num", v: t.v, nt: t.nt, line: t.line };
      if (t.t === "str") return { k: "str", v: t.v, line: t.line };
      if (t.t === "id") {
        if (this.is(".")) {
          this.next();
          var mem = this.next();
          if (mem.t !== "id") throw new SimError(mem.line, "A name is missing after the dot.");
          var full = t.v + "." + mem.v;
          if (!this.is("(")) throw new SimError(mem.line, full + " needs ( ) after it, for example " + full + "();");
          this.calls[full] = (this.calls[full] || 0) + 1;
          return { k: "call", name: full, obj: t.v, args: this.args(full), line: t.line };
        }
        if (this.is("(")) {
          this.calls[t.v] = (this.calls[t.v] || 0) + 1;
          return { k: "call", name: t.v, args: this.args(t.v), line: t.line };
        }
        return { k: "var", name: t.v, line: t.line };
      }
      if (t.t === "op" && t.v === "(") {
        var e = this.expr();
        this.expect(")");
        return e;
      }
      if (t.t === "eof") throw new SimError(t.line, "The code ends too early. Is a } or ) missing?");
      throw new SimError(t.line, "I did not expect " + show(t) + " here.");
    }
  };
  function show(t) { return t.t === "eof" ? "the end of the code" : t.t === "str" ? "\"" + t.v + "\"" : "'" + t.v + "'"; }

  /* ---------------- helpers ---------------- */
  function lev(a, b) {
    var m = [], i, j;
    for (i = 0; i <= a.length; i++) { m[i] = [i]; }
    for (j = 0; j <= b.length; j++) { m[0][j] = j; }
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return m[a.length][b.length];
  }
  function suggest(name, list) {
    var best = null, bd = 99;
    list.forEach(function (c) {
      if (c === name) return;
      var d = c.toLowerCase() === name.toLowerCase() ? 0 : lev(c.toLowerCase(), name.toLowerCase());
      if (d < bd) { bd = d; best = c; }
    });
    return bd <= (name.length > 4 ? 2 : name.length > 2 ? 1 : 0) ? best : null;
  }
  var RANK = { bool: 0, char: 0, byte: 0, int: 1, uint: 2, long: 3, ulong: 4, float: 5 };
  function wrap(t, v) {
    switch (t) {
      case "int": v = Math.trunc(v); return ((v + 32768) % 65536 + 65536) % 65536 - 32768;
      case "uint": v = Math.trunc(v); return ((v % 65536) + 65536) % 65536;
      case "long": v = Math.trunc(v); return ((v + 2147483648) % 4294967296 + 4294967296) % 4294967296 - 2147483648;
      case "ulong": v = Math.trunc(v); return ((v % 4294967296) + 4294967296) % 4294967296;
      case "byte": v = Math.trunc(v); return ((v % 256) + 256) % 256;
      case "char": v = Math.trunc(v); return ((v + 128) % 256 + 256) % 256 - 128;
      case "bool": return v ? 1 : 0;
      default: return v;
    }
  }
  function V(t, v) { return { t: t, v: wrap(t, v) }; }
  function promote(t) { return RANK[t] === 0 ? "int" : t; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var CONSTS = { HIGH: V("int", 1), LOW: V("int", 0), OUTPUT: V("int", 1), INPUT: V("int", 0), INPUT_PULLUP: V("int", 2),
    LED_BUILTIN: V("int", 13), A0: V("int", 14), A1: V("int", 15), A2: V("int", 16), A3: V("int", 17), A4: V("int", 18), A5: V("int", 19),
    "true": V("bool", 1), "false": V("bool", 0), PI: V("float", Math.PI), DEC: V("int", 10), HEX: V("int", 16), OCT: V("int", 8), BIN: V("int", 2) };
  var BUILTINS = ["delay", "delayMicroseconds", "millis", "micros", "pinMode", "digitalWrite", "digitalRead", "analogRead", "analogWrite",
    "random", "randomSeed", "abs", "min", "max", "constrain", "map", "sq", "sqrt", "pow", "log", "exp", "round", "tone", "noTone"];
  var SERIAL = ["begin", "print", "println", "available", "read", "peek", "parseInt", "parseFloat", "flush", "end", "write"];

  function Signal(kind, val) { this.kind = kind; this.val = val; }

  /* ---------------- interpreter ---------------- */
  function Machine(prog, opts) {
    this.prog = prog;
    this.opts = opts || {};
    this.time = 0; this.steps = 0; this.depth = 0;
    this.out = ""; this.inBuf = "";
    this.serialOn = false; this.warned = {};
    this.pins = {}; this.modes = {}; this.ledEvents = []; this.warnings = []; this.pwm = {};
    /* buttons: pins with a push button connected. Live: this.buttons[pin] = true while pressed.
       Checks: opts.presses = [{ pin, at (ms), dur (ms), bounce (true = contacts bounce for 4 ms) }]
       Buttons are wired from the pin to GND (as in the course): INPUT_PULLUP reads pressed = LOW. */
    this.buttons = {};
    (this.opts.buttons || []).forEach(function (p) { this.buttons[p] = false; }, this);
    this.presses = this.opts.presses || null;
    /* sensors on A0–A5: live this.analog[14..19] = 0…1023 (sliders); checks: opts.analog = { A0: number | function(ms) | [[ms, value], ...] } */
    this.analog = {};
    this.analogScript = {};
    var asrc = this.opts.analog || {};
    Object.keys(asrc).forEach(function (k) { var n = /^A(\d)$/.exec(k) ? 14 + +k.slice(1) : +k; this.analogScript[n] = asrc[k]; }, this);
    (this.opts.sensors || []).forEach(function (sp) { this.analog[sp.pin] = sp.value; }, this);
    this.rng = mulberry(this.opts.seed || 12345);
    this.nrng = mulberry(777);
    this.globals = { vars: {}, parent: null };
  }
  Machine.prototype = {
    analogAt: function (pin) {
      var sc = this.analogScript[pin], t = this.time;
      if (sc !== undefined) {
        if (typeof sc === "function") return sc(t);
        if (typeof sc === "number") return sc;
        var v = sc[0][1];
        for (var i = 0; i < sc.length; i++) if (sc[i][0] <= t) v = sc[i][1];
        return v;
      }
      if (!Object.prototype.hasOwnProperty.call(this.analog, pin)) return null;
      var amp = (this.opts.noise || {})[pin];                           // live sliders: optional electrical noise of +/- amp
      if (!amp) return this.analog[pin];
      return Math.max(0, Math.min(1023, this.analog[pin] + Math.round((this.nrng() * 2 - 1) * amp)));
    },
    buttonAt: function (pin) {
      if (this.presses) {
        var list = this.presses.filter(function (p) { return p.pin === pin; });
        if (!list.length) return Object.prototype.hasOwnProperty.call(this.buttons, pin) ? this.buttons[pin] : null;
        var t = this.time;
        for (var i = 0; i < list.length; i++) {
          var p = list[i], end = p.at + p.dur;
          if (p.bounce && t >= p.at && t < p.at + 5) return Math.floor(t - p.at) % 2 === 0;
          if (p.bounce && t >= end && t < end + 5) return Math.floor(t - end) % 2 === 1;
          if (t >= p.at && t < end) return true;
        }
        return false;
      }
      return Object.prototype.hasOwnProperty.call(this.buttons, pin) ? this.buttons[pin] : null;
    },
    emit: function (s) {
      if (!this.serialOn) {
        if (!this.warned.serial) { this.warned.serial = true; this.warnings.push("serial"); if (this.opts.onNote) this.opts.onNote("Nothing is shown: Serial.begin(9600); is missing in setup()."); }
        return;
      }
      this.out += s;
      if (this.opts.onOut) this.opts.onOut(s);
    },
    lookup: function (sc, name, line) {
      for (var s = sc; s; s = s.parent) if (Object.prototype.hasOwnProperty.call(s.vars, name)) return s.vars[name];
      if (CONSTS[name]) return { t: CONSTS[name].t, v: CONSTS[name].v, isConst: true };
      var names = Object.keys(CONSTS).concat(Object.keys(this.prog.funcs));
      for (var s2 = sc; s2; s2 = s2.parent) names = names.concat(Object.keys(s2.vars));
      if (this.prog.funcs[name]) throw new SimError(line, name + " is a function. To use it, write " + name + "( ).");
      var near = suggest(name, names);
      throw new SimError(line, "'" + name + "' was not declared. " + (near ? "Did you mean '" + near + "'? (Capital letters matter.)" : "Make it first, for example: int " + name + " = 0;"));
    },
    declare: function (sc, type, name, val, line) {
      if (Object.prototype.hasOwnProperty.call(sc.vars, name)) throw new SimError(line, "'" + name + "' is made twice here. Make each variable only once.");
      sc.vars[name] = { t: type, v: wrap(type, val === undefined ? 0 : val) };
    },
    num: function (val, line, what) {
      if (val === undefined) throw new SimError(line, "This function gives nothing back (void), so it cannot be used as a value" + (what ? " in " + what : "") + ".");
      if (val.t === "str") throw new SimError(line, "You cannot do maths with text. To print text and a number, use two print commands.");
      return val;
    },
    run: function* () {
      var self = this;
      for (var g = 0; g < this.prog.globals.length; g++) yield* this.execDecl(this.prog.globals[g], this.globals);
      yield* this.call("setup", [], 0);
      for (;;) {
        yield* this.call("loop", [], 0);
        self.time += 1;
        yield { loopEnd: true };
      }
    },
    execDecl: function* (d, sc) {
      for (var i = 0; i < d.list.length; i++) {
        var it = d.list[i], v = 0;
        if (it.init) {
          var r = yield* this.eval(it.init, sc);
          if (r === undefined) this.num(r, it.line);
          if (r.t === "str") throw new SimError(it.line, "A number box cannot hold text. Text goes straight into Serial.print(\"...\").");
          v = r.v;
        }
        this.declare(sc, d.type, it.name, v, it.line);
      }
    },
    tick: function* () {
      this.steps++;
      if (this.steps % 400 === 0) yield { tick: true };
    },
    exec: function* (s, sc) {
      yield* this.tick();
      switch (s.k) {
        case "block": {
          var inner = { vars: {}, parent: sc };
          for (var i = 0; i < s.body.length; i++) yield* this.exec(s.body[i], inner);
          return;
        }
        case "empty": return;
        case "decl": yield* this.execDecl(s, sc); return;
        case "expr": yield* this.eval(s.e, sc); return;
        case "if": {
          var c = this.num(yield* this.eval(s.c, sc), s.line, "if");
          if (c.v) yield* this.exec(s.th, sc); else if (s.el) yield* this.exec(s.el, sc);
          return;
        }
        case "while":
          for (;;) {
            var w = this.num(yield* this.eval(s.c, sc), s.line, "while");
            if (!w.v) break;
            try { yield* this.exec(s.body, sc); } catch (e) { if (e instanceof Signal && e.kind === "break") break; if (!(e instanceof Signal && e.kind === "continue")) throw e; }
          }
          return;
        case "do":
          for (;;) {
            try { yield* this.exec(s.body, sc); } catch (e) { if (e instanceof Signal && e.kind === "break") break; if (!(e instanceof Signal && e.kind === "continue")) throw e; }
            var dc = this.num(yield* this.eval(s.c, sc), s.line, "while");
            if (!dc.v) break;
          }
          return;
        case "for": {
          var fs = { vars: {}, parent: sc };
          if (s.init) { if (s.init.k === "decl") yield* this.execDecl(s.init, fs); else yield* this.eval(s.init.e, fs); }
          for (;;) {
            if (s.c) { var fc = this.num(yield* this.eval(s.c, fs), s.line, "for"); if (!fc.v) break; }
            try { yield* this.exec(s.body, fs); } catch (e) { if (e instanceof Signal && e.kind === "break") break; if (!(e instanceof Signal && e.kind === "continue")) throw e; }
            for (var u = 0; u < s.upd.length; u++) yield* this.eval(s.upd[u], fs);
            yield* this.tick();
          }
          return;
        }
        case "return": throw new Signal("return", s.e ? yield* this.eval(s.e, sc) : undefined);
        case "break": throw new Signal("break");
        case "continue": throw new Signal("continue");
      }
    },
    call: function* (name, args, line) {
      var f = this.prog.funcs[name];
      if (args.length !== f.params.length) throw new SimError(line, name + " needs " + f.params.length + " value" + (f.params.length === 1 ? "" : "s") + " in ( ), but got " + args.length + ".");
      if (++this.depth > 200) throw new SimError(line, "Your functions call each other too many times (more than 200 deep). Is a function calling itself?");
      var sc = { vars: {}, parent: this.globals };
      f.params.forEach(function (p, i) {
        if (args[i] === undefined) throw new SimError(line, "A void function cannot be used as a value for " + name + ".");
        if (args[i].t === "str") throw new SimError(line, name + " needs a number for " + p.name + ", not text.");
        sc.vars[p.name] = { t: p.type, v: wrap(p.type, args[i].v) };
      });
      var ret;
      try { yield* this.exec(f.body, sc); }
      catch (e) {
        if (e instanceof Signal && e.kind === "return") ret = e.val;
        else if (e instanceof Signal) throw new SimError(line, e.kind + " can only be used inside a loop.");
        else throw e;
      }
      this.depth--;
      if (f.ret === "void") return undefined;
      if (ret === undefined) return V(f.ret, 0);
      if (ret.t === "str") throw new SimError(f.line, name + " must give back a number, not text.");
      return V(f.ret, ret.v);
    },
    eval: function* (e, sc) {
      switch (e.k) {
        case "num": return { t: e.nt, v: e.v };
        case "str": return { t: "str", v: e.v };
        case "var": { var r = this.lookup(sc, e.name, e.line); return { t: r.t, v: r.v }; }
        case "assign": {
          var tgt = this.lookup(sc, e.name, e.line);
          if (tgt.isConst) throw new SimError(e.line, e.name + " is a fixed value and cannot be changed.");
          var val = yield* this.eval(e.e, sc);
          this.num(val, e.line, "=");
          if (e.op !== "=") val = this.arith(e.op[0], { t: tgt.t, v: tgt.v }, val, e.line);
          tgt.v = wrap(tgt.t, val.v);
          return { t: tgt.t, v: tgt.v };
        }
        case "inc": {
          var iv = this.lookup(sc, e.name, e.line);
          if (iv.isConst) throw new SimError(e.line, e.name + " is a fixed value and cannot be changed.");
          var old = iv.v;
          iv.v = wrap(iv.t, iv.v + (e.op === "++" ? 1 : -1));
          return { t: iv.t, v: e.pre ? iv.v : old };
        }
        case "tern": {
          var tc = this.num(yield* this.eval(e.c, sc), e.line);
          return yield* this.eval(tc.v ? e.a : e.b, sc);
        }
        case "cast": { var cv = this.num(yield* this.eval(e.e, sc), e.line); return V(e.type, cv.v); }
        case "un": {
          var u = this.num(yield* this.eval(e.e, sc), e.line);
          if (e.op === "!") return V("bool", !u.v);
          if (e.op === "~") return V(promote(u.t), ~u.v);
          if (e.op === "-") return V(promote(u.t), -u.v);
          return { t: promote(u.t), v: u.v };
        }
        case "bin": {
          if (e.op === "&&" || e.op === "||") {
            var la = this.num(yield* this.eval(e.a, sc), e.line);
            if (e.op === "&&" && !la.v) return V("bool", 0);
            if (e.op === "||" && la.v) return V("bool", 1);
            var lb = this.num(yield* this.eval(e.b, sc), e.line);
            return V("bool", lb.v);
          }
          var a = yield* this.eval(e.a, sc), b = yield* this.eval(e.b, sc);
          if (e.op === "+" && (a && a.t === "str" || b && b.t === "str")) throw new SimError(e.line, "You cannot join text and numbers with + here. Use two commands: Serial.print(\"Score: \"); Serial.println(score);");
          this.num(a, e.line); this.num(b, e.line);
          return this.arith(e.op, a, b, e.line);
        }
        case "call": return yield* this.callExpr(e, sc);
      }
    },
    arith: function (op, a, b, line) {
      var t = RANK[promote(a.t)] >= RANK[promote(b.t)] ? promote(a.t) : promote(b.t);
      var x = a.v, y = b.v, fl = t === "float";
      switch (op) {
        case "+": return V(t, x + y);
        case "-": return V(t, x - y);
        case "*": return fl ? V(t, x * y) : V(t, Number(BigInt(Math.trunc(x)) * BigInt(Math.trunc(y)) % 4294967296n));
        case "/": if (y === 0) throw new SimError(line, "Division by 0 is not possible. Check the number after /.");
          return V(t, fl ? x / y : Math.trunc(x / y));
        case "%": if (fl) throw new SimError(line, "% only works with whole numbers (int or long), not float.");
          if (y === 0) throw new SimError(line, "Division by 0 is not possible. Check the number after %.");
          return V(t, x % y);
        case "==": return V("bool", x === y);
        case "!=": return V("bool", x !== y);
        case "<": return V("bool", x < y);
        case ">": return V("bool", x > y);
        case "<=": return V("bool", x <= y);
        case ">=": return V("bool", x >= y);
        case "&": return V(t, x & y);
        case "|": return V(t, x | y);
        case "^": return V(t, x ^ y);
        case "<<": return V(t, x * Math.pow(2, y));
        case ">>": return V(t, Math.floor(x / Math.pow(2, y)));
      }
      throw new SimError(line, "The sign " + op + " is not supported.");
    },
    fmt: function (v, base) {
      if (v === undefined) return "";
      if (v.t === "str") return v.v;
      if (v.t === "char") return String.fromCharCode((v.v + 256) % 256);
      if (v.t === "float") {
        var d = base === undefined ? 2 : base.v;
        if (!isFinite(v.v)) return isNaN(v.v) ? "nan" : "inf";
        return v.v.toFixed(Math.max(0, Math.min(d, 10)));
      }
      if (base && base.v !== 10) {
        var n = v.v < 0 ? (v.t === "int" ? v.v + 65536 : v.v + 4294967296) : v.v;
        return n.toString(base.v).toUpperCase();
      }
      return String(v.v);
    },
    callExpr: function* (e, sc) {
      var args = [], i;
      for (i = 0; i < e.args.length; i++) args.push(yield* this.eval(e.args[i], sc));
      var n = e.name, L = e.line, self = this;
      function need(k) { if (args.length < k) throw new SimError(L, n + " needs " + k + " value" + (k > 1 ? "s" : "") + " in ( )."); for (var j = 0; j < args.length; j++) self.num(args[j], L, n); }
      if (e.obj) {
        if (e.obj !== "Serial") throw new SimError(L, "'" + e.obj + "' is not known. Did you mean 'Serial'?");
        var m = n.slice(7);
        if (SERIAL.indexOf(m) < 0) { var nm = suggest(m, SERIAL); throw new SimError(L, "Serial." + m + " is not known." + (nm ? " Did you mean Serial." + nm + "?" : "")); }
        switch (m) {
          case "begin": need(1); this.serialOn = true; this.baud = args[0].v; return undefined;
          case "print": case "println":
            if (args.length > 2) throw new SimError(L, "Serial." + m + " prints one thing at a time. Use one Serial.print for each value.");
            if (args[0] === undefined && args.length) this.num(undefined, L);
            this.emit(this.fmt(args[0], args[1]) + (m === "println" ? "\n" : ""));
            return undefined;
          case "write": need(1); this.emit(args[0].t === "str" ? args[0].v : String.fromCharCode(args[0].v)); return undefined;
          case "available": return V("int", this.inBuf.length);
          case "read": if (!this.inBuf.length) return V("int", -1); var ch = this.inBuf.charCodeAt(0); this.inBuf = this.inBuf.slice(1); return V("int", ch);
          case "peek": return V("int", this.inBuf.length ? this.inBuf.charCodeAt(0) : -1);
          case "parseInt": case "parseFloat": {
            var re = m === "parseInt" ? /^[^-0-9]*(-?\d+)/ : /^[^-0-9.]*(-?\d*\.?\d+)/;
            var mm = re.exec(this.inBuf);
            if (!mm) { this.inBuf = this.inBuf.replace(/^[^-0-9]*/, ""); this.time += 1000; yield { delay: 1000 }; return V(m === "parseInt" ? "long" : "float", 0); }
            this.inBuf = this.inBuf.slice(mm[0].length);
            return m === "parseInt" ? V("long", parseInt(mm[1], 10)) : V("float", parseFloat(mm[1]));
          }
          default: return undefined;
        }
      }
      if (this.prog.funcs[n]) return yield* this.call(n, args, L);
      if (BUILTINS.indexOf(n) < 0) {
        var near = suggest(n, BUILTINS.concat(Object.keys(this.prog.funcs)));
        throw new SimError(L, "'" + n + "' was not declared. " + (near ? "Did you mean '" + near + "'? (Capital letters matter.)" : "Is the name spelled right?"));
      }
      switch (n) {
        case "delay": need(1);
          if (args[0].v < 0) throw new SimError(L, "delay needs a positive number of milliseconds.");
          this.time += args[0].v; yield { delay: args[0].v }; return undefined;
        case "delayMicroseconds": need(1); return undefined;
        case "millis": return V("ulong", this.time);
        case "micros": return V("ulong", this.time * 1000);
        case "pinMode": need(2); this.modes[args[0].v] = args[1].v; return undefined;
        case "digitalWrite": {
          need(2);
          var pin = args[0].v, on = args[1].v ? 1 : 0;
          if (this.modes[pin] !== 1 && !this.warned["mode" + pin]) { this.warned["mode" + pin] = true; this.warnings.push("pinMode" + pin); if (this.opts.onNote) this.opts.onNote("Tip: pinMode(" + (pin === 13 ? "LED_BUILTIN" : pin) + ", OUTPUT); is missing in setup(). On a real board the light would be very dim."); }
          if (this.pins[pin] !== on || this.pwm[pin] !== undefined) {
            this.pins[pin] = on;
            delete this.pwm[pin];
            this.ledEvents.push({ t: this.time, pin: pin, v: on, level: on ? 255 : 0 });
            if (pin === 13 && this.opts.onLed) this.opts.onLed(!!on);
            if (this.opts.onPin) this.opts.onPin(pin, on ? 255 : 0);
          }
          return undefined;
        }
        case "digitalRead": {
          need(1);
          var rp = args[0].v, md = this.modes[rp];
          if (md === 1) return V("int", this.pins[rp] || 0);              // reading an output pin: its own value
          var pressed = this.buttonAt(rp);
          if (pressed === null) {                                         // nothing connected
            if (md === 2) return V("int", 1);
            if (!this.warned["float" + rp]) { this.warned["float" + rp] = true; this.warnings.push("float" + rp); }
            return V("int", Math.random() < 0.5 ? 1 : 0);                 // a loose input reads random values
          }
          if (md === 2) return V("int", pressed ? 0 : 1);                 // INPUT_PULLUP: button to GND, pressed = LOW
          // INPUT without pull-up: the course wires buttons to GND, so pressed = LOW and released = floating (random)
          if (!this.warned["float" + rp]) { this.warned["float" + rp] = true; this.warnings.push("float" + rp); if (this.opts.onNote) this.opts.onNote("Pin " + rp + " is floating when the button is not pressed: use INPUT_PULLUP."); }
          return V("int", pressed ? 0 : (Math.random() < 0.5 ? 1 : 0));
        }
        case "analogRead": {
          need(1);
          var apn = args[0].v < 6 ? args[0].v + 14 : args[0].v;          // analogRead(0) = analogRead(A0)
          this.time += 0.1;                                          // one reading takes about 0.1 ms
          var av = this.analogAt(apn);
          if (av === null) av = 300 + Math.floor(Math.random() * 400);   // nothing connected: noise
          return V("int", Math.max(0, Math.min(1023, Math.round(av))));
        }
        case "analogWrite": {
          need(2);
          var ap = args[0].v, lv = Math.max(0, Math.min(255, args[1].v));
          if ([3, 5, 6, 9, 10, 11].indexOf(ap) < 0) {
            if (!this.warned["pwm" + ap]) { this.warned["pwm" + ap] = true; this.warnings.push("pwm" + ap); if (this.opts.onNote) this.opts.onNote("Pin " + ap + " has no ~, so analogWrite can only switch it fully on (128 or more) or off."); }
            lv = lv >= 128 ? 255 : 0;
          }
          if (this.modes[ap] !== 1 && !this.warned["mode" + ap]) { this.warned["mode" + ap] = true; this.warnings.push("pinMode" + ap); }
          if (this.pwm[ap] !== lv) {
            this.pwm[ap] = lv; this.pins[ap] = lv > 0 ? 1 : 0;
            this.ledEvents.push({ t: this.time, pin: ap, v: lv > 0 ? 1 : 0, level: lv });
            if (this.opts.onPin) this.opts.onPin(ap, lv);
            if (ap === 13 && this.opts.onLed) this.opts.onLed(lv > 0);
          }
          return undefined;
        }
        case "randomSeed": need(1); this.rng = mulberry(args[0].v | 0); return undefined;
        case "random": {
          need(1);
          var lo = args.length > 1 ? args[0].v : 0, hi = args.length > 1 ? args[1].v : args[0].v;
          if (hi <= lo) return V("long", lo);
          return V("long", lo + Math.floor(this.rng() * (hi - lo)));
        }
        case "abs": need(1); return { t: promote(args[0].t), v: Math.abs(args[0].v) };
        case "min": need(2); return this.arith("+", args[0].v < args[1].v ? args[0] : args[1], V("int", 0), L);
        case "max": need(2); return this.arith("+", args[0].v > args[1].v ? args[0] : args[1], V("int", 0), L);
        case "constrain": need(3); return { t: promote(args[0].t), v: Math.min(Math.max(args[0].v, args[1].v), args[2].v) };
        case "map": need(5); if (args[2].v === args[1].v) throw new SimError(L, "map: the two \"from\" numbers must be different."); return V("long", Math.trunc((args[0].v - args[1].v) * (args[4].v - args[3].v) / (args[2].v - args[1].v)) + args[3].v);   // whole-number maths, like the real map()
        case "sq": need(1); return this.arith("*", args[0], args[0], L);
        case "sqrt": need(1); return V("float", Math.sqrt(args[0].v));
        case "pow": need(2); return V("float", Math.pow(args[0].v, args[1].v));
        case "log": need(1); if (args[0].v <= 0) throw new SimError(L, "log() needs a number bigger than 0."); return V("float", Math.log(args[0].v));
        case "exp": need(1); return V("float", Math.exp(args[0].v));
        case "round": need(1); return V("long", Math.round(args[0].v));
        case "tone": case "noTone": return undefined;
      }
    }
  };

  /* ---------------- static check: names (finds typos even in code that does not run) ---------------- */
  function resolve(prog) {
    var funcs = prog.funcs, globals = {};
    prog.globals.forEach(function (d) { d.list.forEach(function (it) { globals[it.name] = 1; }); });
    function has(stack, n) { for (var i = stack.length - 1; i >= 0; i--) if (stack[i][n]) return true; return !!globals[n]; }
    function all(stack) { var a = Object.keys(globals).concat(Object.keys(CONSTS), Object.keys(funcs)); stack.forEach(function (s) { a = a.concat(Object.keys(s)); }); return a; }
    function varRef(n, line, stack) {
      if (has(stack, n) || CONSTS[n]) return;
      if (funcs[n]) throw new SimError(line, n + " is a function. To use it, write " + n + "( ).");
      var near = suggest(n, all(stack));
      throw new SimError(line, "'" + n + "' was not declared. " + (near ? "Did you mean '" + near + "'? (Capital letters matter.)" : "Make it first, for example: int " + n + " = 0;"));
    }
    function ex(e, st) {
      if (!e) return;
      switch (e.k) {
        case "var": varRef(e.name, e.line, st); break;
        case "assign": varRef(e.name, e.line, st); ex(e.e, st); break;
        case "inc": varRef(e.name, e.line, st); break;
        case "tern": ex(e.c, st); ex(e.a, st); ex(e.b, st); break;
        case "cast": case "un": ex(e.e, st); break;
        case "bin": ex(e.a, st); ex(e.b, st); break;
        case "call":
          if (e.obj) {
            if (e.obj !== "Serial") throw new SimError(e.line, "'" + e.obj + "' is not known. Did you mean 'Serial'?");
            var m = e.name.slice(7);
            if (SERIAL.indexOf(m) < 0) { var nm = suggest(m, SERIAL); throw new SimError(e.line, "Serial." + m + " is not known." + (nm ? " Did you mean Serial." + nm + "?" : "")); }
          } else if (!funcs[e.name] && BUILTINS.indexOf(e.name) < 0) {
            var near = suggest(e.name, BUILTINS.concat(Object.keys(funcs)));
            throw new SimError(e.line, "'" + e.name + "' was not declared. " + (near ? "Did you mean '" + near + "'? (Capital letters matter.)" : "Is the name spelled right?"));
          }
          e.args.forEach(function (a) { ex(a, st); });
          if (funcs[e.name] && funcs[e.name].params.length !== e.args.length)
            throw new SimError(e.line, e.name + " needs " + funcs[e.name].params.length + " value" + (funcs[e.name].params.length === 1 ? "" : "s") + " in ( ), but got " + e.args.length + ".");
          break;
      }
    }
    function decl(d, st) { d.list.forEach(function (it) { ex(it.init, st); st[st.length - 1][it.name] = 1; }); }
    function sm(s, st) {
      switch (s.k) {
        case "block": st.push({}); s.body.forEach(function (b) { sm(b, st); }); st.pop(); break;
        case "decl": decl(s, st); break;
        case "expr": ex(s.e, st); break;
        case "if": ex(s.c, st); sm(s.th, st); if (s.el) sm(s.el, st); break;
        case "while": case "do": ex(s.c, st); sm(s.body, st); break;
        case "for": st.push({}); if (s.init) { if (s.init.k === "decl") decl(s.init, st); else ex(s.init.e, st); } ex(s.c, st); s.upd.forEach(function (u) { ex(u, st); }); sm(s.body, st); st.pop(); break;
        case "return": ex(s.e, st); break;
      }
    }
    prog.globals.forEach(function (d) { d.list.forEach(function (it) { ex(it.init, []); }); });
    Object.keys(funcs).forEach(function (n) {
      var f = funcs[n], top = {};
      f.params.forEach(function (p) { top[p.name] = 1; });
      sm(f.body, [top]);
    });
  }

  /* ---------------- public API ---------------- */
  function compile(src) {
    try {
      var p = new Parser(lex(src));
      var prog = p.program();
      resolve(prog);
      prog.src = src;
      return { ok: true, prog: prog };
    } catch (e) {
      if (e instanceof SimError) return { ok: false, error: { line: e.line, msg: e.msg } };
      throw e;
    }
  }
  function errOf(e) {
    if (e instanceof SimError) return { line: e.line, msg: e.msg };
    if (e instanceof Signal) return { line: 0, msg: e.kind + " was used outside a loop or function." };
    if (e instanceof RangeError) return { line: 0, msg: "Your code goes too deep (too many function calls inside each other)." };
    throw e;
  }

  /* Fast run for checking: virtual time, inputs typed one after another. */
  function runFast(prog, o) {
    o = o || {};
    var m = new Machine(prog, { seed: o.seed, buttons: o.buttons, presses: o.presses, analog: o.analog, sensors: o.sensors });
    var gen = m.run(), loops = 0, maxLoops = o.loops || 5, maxSteps = o.maxSteps || 300000 + (o.untilMs || 0) * 200, maxMs = o.maxMs || Math.max(120000, (o.untilMs || 0) + 1000);
    var until = o.untilMs || 0;
    var inputs = (o.inputs || []).slice(), lastIn = -1e9, res = { error: null, timedOut: false, stuck: false };
    try {
      for (;;) {
        if (inputs.length && !m.inBuf.length && m.time - lastIn >= 200 && (loops > 0 || o.inputAtStart)) {
          m.inBuf += inputs.shift(); lastIn = m.time;
        }
        var r = gen.next();
        if (r.done) break;
        if (r.value.loopEnd) {
          loops++;
          if (loops >= maxLoops && !inputs.length && !m.inBuf.length && m.time >= until) break;
          if (loops > maxLoops + 20000 + until) break;
        }
        if (m.steps > maxSteps) { res.stuck = true; break; }
        if (m.time > maxMs) { res.timedOut = true; break; }
      }
    } catch (e) { res.error = errOf(e); }
    res.out = m.out; res.loops = loops; res.time = m.time; res.ledEvents = m.ledEvents; res.warnings = m.warnings; res.steps = m.steps;
    res.pins = m.pins; res.pwm = m.pwm; res.modes = m.modes;
    /* helpers for checks */
    res.pinEvents = function (pin) { return m.ledEvents.filter(function (e) { return e.pin === pin; }); };
    res.levelAt = function (pin, t) { var v = 0; m.ledEvents.forEach(function (e) { if (e.pin === pin && e.t <= t) v = e.level !== undefined ? e.level : (e.v ? 255 : 0); }); return v; };
    res.onCount = function (pin) { return m.ledEvents.filter(function (e) { return e.pin === pin && e.v; }).length; };
    return res;
  }

  /* Real-time run: delays are real (up to a speed factor), output streamed. */
  function runLive(prog, o) {
    o = o || {};
    var m = new Machine(prog, { onOut: o.onOut, onLed: o.onLed, onNote: o.onNote, onPin: o.onPin, buttons: o.buttons, sensors: o.sensors, noise: o.noise, seed: Date.now() & 0xffff });
    var gen = m.run(), stopped = false, timer = null, quietLoops = 0, started = Date.now(), maxSec = o.maxSeconds || 120;
    function finish(err, why) { stopped = true; clearTimeout(timer); if (o.onEnd) o.onEnd(err ? errOf(err) : null, why); }
    function step() {
      if (stopped) return;
      if ((Date.now() - started) / 1000 > maxSec) { finish(null, "time"); return; }
      var budget = 3000;
      try {
        while (budget-- > 0) {
          var r = gen.next();
          if (r.done) { finish(null, "done"); return; }
          var v = r.value;
          if (v.delay !== undefined) { quietLoops = 0; timer = setTimeout(step, Math.max(0, v.delay / (o.speed || 1))); return; }
          if (v.loopEnd) { if (++quietLoops % 20 === 0) { timer = setTimeout(step, 20); return; } }   // about 1 ms per loop(), like a real board that is busy
          if (v.tick) { timer = setTimeout(step, 0); return; }
        }
        timer = setTimeout(step, 0);
      } catch (e) { finish(e, "error"); }
    }
    timer = setTimeout(step, 0);
    return {
      stop: function () { if (!stopped) finish(null, "stopped"); },
      send: function (txt) { m.inBuf += txt; },
      setButton: function (pin, pressed) { m.buttons[pin] = !!pressed; },
      setAnalog: function (pin, value) { m.analog[pin] = value; },
      machine: m
    };
  }

  function stripComments(src) {
    return src.replace(/"(?:[^"\\\n]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, function (s) { return s[0] === '"' ? s : s[1] === "*" ? s.replace(/[^\n]/g, " ") : ""; });
  }
  function stripStrings(src) { return stripComments(src).replace(/"(?:[^"\\\n]|\\.)*"/g, '""'); }

  window.ArduinoSim = { compile: compile, runFast: runFast, runLive: runLive, stripComments: stripComments, stripStrings: stripStrings };
})();
