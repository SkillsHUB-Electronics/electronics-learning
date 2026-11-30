// Quick tests for assets/arduino-sim.js:  node tools/sim-test.js
// Prints the output or the error message for many sample sketches and typical student mistakes.
global.window = {};
require(process.argv[2] || require("path").join(__dirname, "../assets/arduino-sim.js"));
const S = window.ArduinoSim;
function t(name, src, opts, expect) {
  const c = S.compile(src);
  if (!c.ok) { console.log(name, "COMPILE ERR line", c.error.line, ":", c.error.msg); return; }
  const r = S.runFast(c.prog, opts || {});
  console.log(name, JSON.stringify(r.out).slice(0, 160), r.error ? "ERR " + r.error.line + " " + r.error.msg : "", r.stuck ? "STUCK" : "", r.warnings.join(","), "leds=" + r.ledEvents.length);
}
t("hello", `void setup(){ Serial.begin(9600); Serial.println("Hello!"); } void loop(){ Serial.println("Again..."); delay(1000); }`, {loops:3});
t("print", `void setup(){ Serial.begin(9600); Serial.print("Red "); Serial.print("Green "); Serial.println("Blue"); Serial.println("Yellow"); Serial.println(5 + 3); Serial.println("5 + 3"); } void loop(){}`);
t("bug1", `void setup() {\n  Serial.begin(9600)\n  serial.println("My robot");\n}\nvoid loop(){}`);
t("bug2", `void setup() {\n  Serial.begin(9600);\n  serial.println("My robot");\n}\nvoid loop(){}`);
t("bug3", `void setup() {\n  Serial.begin(9600);\n  Serial.println("is ready);\n}\nvoid loop(){}`);
t("bug4", `void setup() {\n  Serial.begin(9600);\n  Serial.println("x");\n\nvoid loop(){}`);
t("nobegin", `void setup(){ Serial.println("hi"); } void loop(){}`);
t("intdiv", `void setup(){ Serial.begin(9600); int a=7; int b=2; Serial.println(a/b); Serial.println(a%b); float c = 7.0/2; Serial.println(c); int big = 300*200; Serial.println(big); long h = 4745 * 24L; Serial.println(h); int bad = 4745*24; Serial.println(bad);} void loop(){}`);
t("ifelse", `int temperature = 30; void setup(){ Serial.begin(9600); pinMode(LED_BUILTIN, OUTPUT); if (temperature > 35) { Serial.println("Very hot"); } else if (temperature > 25) { Serial.println("Hot"); digitalWrite(LED_BUILTIN, HIGH);} else { Serial.println("cold"); } } void loop(){}`);
t("for", `void setup(){ Serial.begin(9600); for (int i = 1; i <= 3; i++) { Serial.print("Round "); Serial.println(i); } Serial.println("Done!"); } void loop(){}`);
t("forcomma", `void setup(){ for (int i = 1, i <= 3, i++) { } } void loop(){}`);
t("countdown", `int count = 3; void setup(){ Serial.begin(9600); pinMode(13, OUTPUT); while (count > 0) { Serial.println(count); digitalWrite(13, HIGH); delay(200); digitalWrite(13, LOW); delay(800); count = count - 1; } Serial.println("Lift off!"); } void loop(){}`);
t("endless", `void setup(){ Serial.begin(9600); int i = 1; while (i > 0) { i = 1; } } void loop(){}`);
t("guess", `int secret; int tries = 0;
void setup() { Serial.begin(9600); randomSeed(analogRead(A0)); secret = 37; Serial.println("go"); }
void loop() { if (Serial.available() > 0) { int guess = Serial.parseInt(); while (Serial.available() > 0) { Serial.read(); }
 if (guess >= 1 && guess <= 100) { tries = tries + 1; Serial.print(guess); if (guess > secret) { Serial.println(" big"); } else if (guess < secret) { Serial.println(" small"); } else { Serial.print(" correct "); Serial.println(tries); } } else { Serial.println("Please"); } } }`, {inputs:["50\n","25\n","37\n"], loops:5});
t("guessNoClear", `void setup(){Serial.begin(9600);} void loop(){ if (Serial.available() > 0) { int g = Serial.parseInt(); Serial.print("got "); Serial.println(g);} }`, {inputs:["42\n"], loops:5});
t("funcs", `void setup(){ Serial.begin(9600); printStars(3); int a = square(4); Serial.println(a); } void loop(){} void printStars(int n){ for(int i=0;i<n;i++){Serial.print("*");} Serial.println(); } int square(int x){ return x*x; }`);
t("sos", `int unit = 200; void setup(){ Serial.begin(9600); pinMode(LED_BUILTIN, OUTPUT);} void loop(){ letterS(); letterO(); letterS(); Serial.println(); delay(2000);} void dot(){ digitalWrite(LED_BUILTIN, HIGH); Serial.print("."); delay(unit); digitalWrite(LED_BUILTIN, LOW); delay(unit);} void dash(){ digitalWrite(LED_BUILTIN, HIGH); Serial.print("-"); delay(unit*3); digitalWrite(LED_BUILTIN, LOW); delay(unit);} void letterS(){ dot(); dot(); dot(); delay(unit*2);} void letterO(){ dash(); dash(); dash(); delay(unit*2);}`, {loops:2});
t("strplus", `void setup(){ Serial.begin(9600); int s=5; Serial.println("Score: " + s);} void loop(){}`);
t("undeclared", `void setup(){ Serial.begin(9600); Serial.println(scroe); } void loop(){} int score = 1;`);
t("Delay", `void setup(){ Delay(100);} void loop(){}`);
t("nosetup", `void loop(){}`);
t("outside", `Serial.begin(9600); void setup(){} void loop(){}`);
t("Void", `Void setup(){} void loop(){}`);
t("voidval", `void f(){} void setup(){ Serial.begin(9600); Serial.println(f()); } void loop(){}`);
t("char", `void setup(){ Serial.begin(9600); char c = 'A'; Serial.println(c); Serial.println(c + 1); Serial.println(3.14159, 3); Serial.println(255, HEX);} void loop(){}`);
t("random", `void setup(){ Serial.begin(9600); for(int i=0;i<5;i++){ Serial.print(random(1,7)); Serial.print(" ");} } void loop(){}`);
t("millis", `void setup(){ Serial.begin(9600);} void loop(){ Serial.println(millis()); delay(500);}`, {loops:3});
t("curly", `void setup(){ Serial.begin(9600); Serial.println(“hi”); } void loop(){}`);
t("elseNoIf", `void setup(){ int x=1; if (x>0) { x=2; } ; else { x=3; } } void loop(){}`);
t("fnInFn", `void setup(){ Serial.begin(9600); void dot() { } } void loop(){}`);
t("typoInBranch", `int t = 10; void setup(){ Serial.begin(9600); if (t > 50) { Serial.prntln("x"); } } void loop(){}`);
t("typoVarBranch", `int t = 10; void setup(){ Serial.begin(9600); if (t > 50) { Serial.println(temp); } } void loop(){}`);
t("scopeLoopVar", `void setup(){ Serial.begin(9600); for (int i=0;i<2;i++){} Serial.println(i); } void loop(){}`);
t("argcount", `void f(int n){} void setup(){ f(); } void loop(){}`);
t("forcomma2", `void setup(){ for (int i = 1, i <= 3, i++) { } } void loop(){}`);
// Part 2: LEDs, PWM and buttons
function tb(name, src, opts, show) {
  const c = S.compile(src);
  if (!c.ok) { console.log(name, "COMPILE ERR", c.error.line, c.error.msg); return; }
  const r = S.runFast(c.prog, opts || {});
  console.log(name, JSON.stringify(r.out).slice(0, 120), r.error ? "ERR " + r.error.msg : "", r.warnings.join(","), show ? show(r) : "");
}
tb("blink9", `void setup(){ pinMode(9, OUTPUT);} void loop(){ digitalWrite(9, HIGH); delay(500); digitalWrite(9, LOW); delay(500);}`, {loops:3}, r => "on9=" + r.onCount(9) + " at600=" + r.levelAt(9, 600));
tb("fade", `void setup(){ pinMode(9, OUTPUT);} void loop(){ for(int b=0;b<=255;b+=51){ analogWrite(9,b); delay(10);} }`, {loops:1}, r => "levels=" + r.pinEvents(9).map(e=>e.level).join(","));
tb("pwm8", `void setup(){ pinMode(8, OUTPUT); analogWrite(8, 100);} void loop(){}`, {loops:1}, r => "level8=" + r.levelAt(8, 10));
tb("button", `void setup(){ Serial.begin(9600); pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT);} void loop(){ if (digitalRead(2) == LOW) { digitalWrite(9, HIGH);} else { digitalWrite(9, LOW);} }`, {buttons:[2], presses:[{pin:2, at:100, dur:200}], untilMs:500}, r => "on9=" + r.onCount(9) + " at150=" + r.levelAt(9,150) + " at400=" + r.levelAt(9,400));
tb("countBounce", `int count=0; int last=HIGH; void setup(){ Serial.begin(9600); pinMode(2, INPUT_PULLUP);} void loop(){ int now = digitalRead(2); if (last == HIGH && now == LOW) { count++; Serial.println(count);} last = now; }`, {buttons:[2], presses:[{pin:2, at:100, dur:300, bounce:true}], untilMs:600});
tb("countDebounce", `int count=0; int last=HIGH; void setup(){ Serial.begin(9600); pinMode(2, INPUT_PULLUP);} void loop(){ int now = digitalRead(2); if (last == HIGH && now == LOW) { count++; Serial.println(count); delay(50);} last = now; }`, {buttons:[2], presses:[{pin:2, at:100, dur:300, bounce:true},{pin:2, at:800, dur:300, bounce:true}], untilMs:1400});
tb("floating", `void setup(){ Serial.begin(9600); pinMode(2, INPUT);} void loop(){ Serial.print(digitalRead(2)); delay(10);}`, {loops:8});
// Part 3: sensors
tb("pot", `void setup(){ Serial.begin(9600);} void loop(){ int v = analogRead(A0); Serial.println(v); delay(100);}`, {loops:3, analog:{A0:[[0,0],[150,512],[250,1023]]}});
tb("potMap", `void setup(){ pinMode(9, OUTPUT);} void loop(){ analogWrite(9, map(analogRead(A0), 0, 1023, 0, 255)); delay(10);}`, {loops:2, analog:{A0:512}}, r => "level9=" + r.levelAt(9, r.time));
tb("tmp36", `void setup(){ Serial.begin(9600);} void loop(){ int raw = analogRead(A1); float v = raw * 5.0 / 1023; float c = (v - 0.5) * 100; Serial.println(c); delay(500);}`, {loops:1, analog:{A1:153}});
tb("pin0", `void setup(){ Serial.begin(9600);} void loop(){ Serial.println(analogRead(0)); delay(100);}`, {loops:1, analog:{A0:777}});
