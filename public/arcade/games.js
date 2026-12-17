// ABA Games, MIT. See LICENSE-games.txt. Each factory isolates one original game.
const cartridges = {
  arcfire() {
    title = "ARCFIRE";

    description = `
    [Hold]
      Set arc
    [Release]
      Fire
    `;

    characters = [
      `
      ll
      l  l
     llll
    l l
      lll
     l
    `,
      `
      ll
    l l
     llll
      l  l
    llll
        l
    `,
      ``,
      `
     llll
      l
     lllll
    l l
      lll
     l
    `,
      `
     llll
      l
    lllll
      l  l
    llll
        l
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 16,
      theme: "crt",
    };

    let pos;
    let moveAngle;
    let moveDist;
    let angle;
    let arcFrom;
    let arcTo;
    let shots;
    let isPressing;
    let enemies;
    let enemyAddAngle;
    let enemyAddTicks;
    let multiplier;

    function update() {
      if (!ticks) {
        pos = vec(50, 50);
        angle = 0;
        shots = [];
        isPressing = false;
        moveAngle = 0;
        moveDist = 0;
        enemies = [];
        enemyAddAngle = rnd(PI * 2);
        enemyAddTicks = 0;
      }
      if (moveDist > 1) {
        pos.add(vec(moveDist * 0.2).rotate(moveAngle));
        moveDist *= 0.2;
        if (!pos.isInRect(10, 10, 90, 90)) {
          moveAngle += PI;
        }
        pos.clamp(10, 90, 10, 90);
      }
      angle += 0.07 * difficulty;
      color("light_blue");
      arc(50, 50, 7, 4);
      color("light_black");
      line(pos, vec(9).rotate(angle).add(pos), 2);
      color("black");
      char(addWithCharCode("a", floor(ticks / 30) % 2), pos, {
        mirror: { x: cos(moveAngle) < 0 ? -1 : 1 },
      });
      let range = 0;
      if (isPressing) {
        arcTo = angle;
        range = 300 / sqrt((arcTo - arcFrom) * 30);
        color("green");
        line(pos, vec(range).rotate(arcFrom).add(pos));
        line(pos, vec(range).rotate(arcTo).add(pos));
        arc(pos, range, 3, arcFrom, arcTo);
      }
      if (isPressing && arcTo - arcFrom > PI) {
        isPressing = false;
      }
      if (isPressing && input.isJustReleased) {
        isPressing = false;
        if (shots.length === 0) {
          play("select");
          shots.push({ pos, d: 0, range, arcFrom, arcTo });
        }
        moveAngle = (arcTo + arcFrom) / 2;
        moveDist = range / 2;
      }
      if (input.isJustPressed) {
        play("laser");
        arcFrom = angle;
        isPressing = true;
        multiplier = 1;
      }
      color("cyan");
      shots = shots.filter((s) => {
        s.d += 2;
        arc(pos, s.d, 5, s.arcFrom, s.arcTo);
        return s.d < s.range;
      });
      enemyAddTicks -= difficulty;
      if (enemyAddTicks < 0) {
        const p = vec(70).rotate(enemyAddAngle).add(50, 50);
        const v = vec(rnd(10))
          .rotate(rnd(PI * 2))
          .add(50, 50)
          .sub(p)
          .div(500 / rnd(1, difficulty));
        enemies.push({ p, v });
        enemyAddTicks += rnd(40, 60);
        if (rnd() < 0.1) {
          enemyAddAngle = rnd(PI * 2);
        } else {
          enemyAddAngle += rnds(0.05);
        }
      }
      color("red");
      enemies = enemies.filter((e) => {
        e.p.add(e.v);
        const c = char(addWithCharCode("d", floor(ticks / 30) % 2), e.p, {
          mirror: { x: cos(e.v.angle) < 0 ? -1 : 1 },
        }).isColliding;
        if (c.rect.cyan) {
          play("powerUp");
          particle(e.p);
          addScore(multiplier, e.p);
          multiplier++;
          return false;
        }
        if (c.char.a || c.char.b || c.rect.light_blue) {
          if (c.rect.light_blue) {
            text("X", vec(e.p).sub(50, 50).div(2).add(50, 50));
          } else {
            text("X", pos);
          }
          play("lucky");
          end();
        }
        return true;
      });
    }
    window.update = update;
  },
  bcannon() {
    title = "B CANNON";

    description = `
    [Tap]  Turn
    [Hold] Fire
    `;

    characters = [
      `
     ll
    ll
     l
     ll
    l
    `,
      `
     ll
    ll
     l
    ll
      l
    `,
      `
    ll ll
    l l l
     lll
    l l l
    ll ll
    `,
    ];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{pos: Vector, vel: Vector, radius: number, invincibleTIcks: number}[]} */
    let balls;
    let nextBallCount;
    let nextBallCountMax;
    let nextBallTicks;
    let ballSpeed;
    /** @type {{from: Vector, angle: number, length: number}} */
    let rope;
    /** @type {{x: number, angle: number, vx: -1 | 1, stopTicks: number, pos:Vector}} */
    let player;
    let targetPos;

    function update() {
      if (!ticks) {
        balls = [];
        nextBallCount = 0;
        nextBallCountMax = 2;
        nextBallTicks = 40;
        ballSpeed = 1;
        rope = { from: vec(), angle: 0, length: 0 };
        player = { x: 40, pos: vec(40, 92), angle: 0, vx: 1, stopTicks: 0 };
        targetPos = vec(50, 50);
      }
      color("light_black");
      rect(0, 0, 100, 5);
      rect(0, 95, 100, 5);
      rect(0, 5, 5, 90);
      rect(95, 5, 5, 90);
      color("black");
      if (rope.length > 0) {
        if (
          !bar(rope.from, rope.length, 3, rope.angle, 0).isColliding.rect
            .light_black
        ) {
          rope.length += sqrt(difficulty) * 2;
        } else {
          rope.length = 0;
        }
      }
      if (balls.length === 0) {
        nextBallTicks++;
        if (nextBallTicks > 60) {
          play("powerUp");
          nextBallTicks = 0;
          nextBallCount++;
          if (nextBallCount > nextBallCountMax) {
            nextBallCount = 1;
            ballSpeed += 0.2;
            nextBallCountMax = clamp(nextBallCountMax + 1, 1, 4);
          }
          let x = 50 - (nextBallCount - 1) * 10 - 20;
          balls = times(nextBallCount, (i) => {
            x += 20;
            return {
              pos: vec(x, 30),
              vel: vec(0, ballSpeed),
              radius: 9,
              invincibleTIcks: 0,
            };
          });
        }
      }
      let nBall;
      let nbDist = 200;
      color("yellow");
      remove(balls, (b) => {
        b.pos.add(b.vel);
        if (
          (b.pos.x < 5 + b.radius && b.vel.x < 0) ||
          (b.pos.x > 95 - b.radius && b.vel.x > 0)
        ) {
          play("hit");
          b.vel.x *= -1;
        }
        if (
          (b.pos.y < 5 + b.radius && b.vel.y < 0) ||
          (b.pos.y > 95 - b.radius && b.vel.y > 0)
        ) {
          play("hit");
          b.vel.y *= -1;
        }
        b.invincibleTIcks--;
        if (arc(b.pos, b.radius).isColliding.rect.black && b.invincibleTIcks < 0) {
          const radius = b.radius * 0.7;
          if (radius < 3) {
            play("jump");
            addScore(balls.length, b.pos);
            particle(b.pos);
            return true;
          }
          play("coin");
          const s = b.vel.length;
          const invincibleTIcks = 30 / sqrt(difficulty);
          let oa = wrap(b.vel.angle - rope.angle - PI, -PI, PI);
          if (abs(oa) > PI / 2) {
            oa = PI - abs(oa);
          }
          if (abs(oa) < PI / 5) {
            oa = PI / 5;
          }
          balls.push({
            pos: vec(b.pos),
            vel: vec(s).rotate(rope.angle + oa),
            radius,
            invincibleTIcks,
          });
          balls.push({
            pos: vec(b.pos),
            vel: vec(s).rotate(rope.angle - oa),
            radius,
            invincibleTIcks,
          });
          return true;
        }
        const d = b.pos.distanceTo(player.pos);
        if (d < nbDist) {
          nbDist = d;
          nBall = b;
        }
      });
      if (nBall != null) {
        targetPos.add(
          // @ts-ignore
          vec(nBall.vel)
            .mul(8 + ballSpeed)
            // @ts-ignore
            .add(nBall.pos)
            .sub(targetPos)
            .mul(0.1 * sqrt(difficulty))
        );
      }
      if (input.isJustPressed) {
        play("select");
        player.vx *= -1;
      }
      if (input.isPressed) {
        if (nBall != null) {
          player.stopTicks++;
        }
      } else {
        player.stopTicks = 0;
        player.x += player.vx * sqrt(difficulty);
        if (player.x < 0) {
          player.angle++;
          player.x = 84 + player.x;
        } else if (player.x >= 84) {
          player.angle--;
          player.x = 84 - player.x;
        }
        player.angle = wrap(player.angle, 0, 4);
      }
      switch (player.angle) {
        case 0:
          player.pos.set(player.x + 8, 92);
          break;
        case 1:
          player.pos.set(8, player.x + 8);
          break;
        case 2:
          player.pos.set(92 - player.x, 8);
          break;
        case 3:
          player.pos.set(92, 92 - player.x);
          break;
      }
      color("black");
      char("c", targetPos);
      if (player.stopTicks === 10) {
        play("laser");
        // @ts-ignore
        rope.angle = player.pos.angleTo(targetPos);
        rope.from.set(player.pos);
        rope.length = 1;
      }
      if (
        char(addWithCharCode("a", floor(ticks / 20) % 2), player.pos, {
          mirror: { x: player.vx },
          rotation: player.angle,
        }).isColliding.rect.yellow
      ) {
        play("explosion");
        end();
      }
    }
    window.update = update;
  },
  bombup() {
    title = "BOMB UP";

    description = `
    [Tap]
     Throw
     Blast
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
      r
     r
     ll
    llll
    llll
     ll
      `,
    ];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 90,
    };

    /** @type {{pos: Vector, vel: Vector}} */
    let player;
    /** @type {{pos: Vector, vel: Vector}} */
    let bomb;
    /** @type {{pos: Vector, ticks: number}} */
    let explosion;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let rocks;
    let nextRockTicks;
    let nextRockX;
    let nextRockVelX;
    let wallY;
    let multiplier;

    function update() {
      if (!ticks) {
        player = { pos: vec(50, 50), vel: vec() };
        bomb = explosion = undefined;
        rocks = [];
        nextRockTicks = 0;
        nextRockX = 80;
        nextRockVelX = 0;
        wallY = 0;
        multiplier = 1;
      }
      let scr = 0;
      if (player.pos.y < 40) {
        scr = (40 - player.pos.y) * 0.3;
      } else if (player.pos.y > 60) {
        scr = (60 - player.pos.y) * 0.2;
      }
      player.vel.y += 0.02;
      if (
        (player.pos.x < 7 && player.vel.x < 0) ||
        (player.pos.x > 93 && player.vel.x > 0)
      ) {
        player.vel.x *= -0.7;
        player.pos.x = clamp(player.pos.x, 7, 93);
      }
      player.vel.mul(0.99);
      player.pos.add(player.vel);
      player.pos.y += scr;
      color("black");
      char(player.vel.y < 0 ? "a" : "b", player.pos, {
        mirror: { x: player.vel.x < 0 ? -1 : 1 },
      });
      if (bomb == null) {
        char("c", player.pos.x + (player.vel.x < 0 ? -2 : 2), player.pos.y);
      }
      if (input.isJustPressed) {
        if (bomb == null) {
          play("select");
          bomb = {
            pos: vec(player.pos.x + (player.vel.x < 0 ? -2 : 2), player.pos.y),
            vel: vec(player.vel.x + (player.vel.x < 0 ? -0.5 : 0.5), player.vel.y),
          };
          multiplier = 1;
        } else if (bomb != null) {
          play("powerUp");
          explosion = { pos: vec(bomb.pos), ticks: 0 };
          color("light_red");
          particle(bomb.pos, 20, 3);
          const d = bomb.pos.distanceTo(player.pos);
          const a = bomb.pos.angleTo(player.pos);
          player.vel.addWithAngle(a, 20 / d);
          bomb = undefined;
        }
      }
      if (bomb != null) {
        if (
          (bomb.pos.x < 7 && bomb.vel.x < 0) ||
          (bomb.pos.x > 93 && bomb.vel.x > 0)
        ) {
          bomb.vel.x *= -0.7;
        }
        bomb.vel.y += 0.15;
        bomb.vel.mul(0.98);
        bomb.pos.add(bomb.vel);
        bomb.pos.y += scr;
        char("c", bomb.pos);
        if (bomb.pos.y > 103) {
          bomb = undefined;
        }
      }
      if (explosion != null) {
        explosion.ticks++;
        const r = sin(explosion.ticks * 0.15) * 25;
        if (r < 0) {
          explosion = undefined;
        } else {
          color("light_red");
          arc(explosion.pos, r);
        }
      }
      nextRockTicks--;
      nextRockVelX += rnds(0.1) * sqrt(difficulty);
      nextRockVelX *= 0.99;
      nextRockX += nextRockVelX;
      if (
        (nextRockX < 7 && nextRockVelX < 0) ||
        (nextRockX > 93 && nextRockVelX > 0)
      ) {
        nextRockVelX *= -0.7;
        nextRockX = clamp(nextRockX, 7, 93);
      }
      if (nextRockTicks < 0) {
        const isBottom = rnd() > (player.pos.y > 30 ? 0.05 : 0.9);
        rocks.push({
          pos: vec(nextRockX, isBottom ? 103 : -3),
          vel: vec(0, isBottom ? -rnd(0.5, sqrt(difficulty)) : player.vel.y / 2),
        });
        nextRockTicks = rnd(8, 10) / difficulty;
      }
      color("red");
      remove(rocks, (r) => {
        r.pos.add(r.vel);
        r.vel.y += 0.01;
        r.vel.mul(0.99);
        r.pos.add(r.vel);
        r.pos.y += scr;
        particle(r.pos, 0.1, r.vel.length * -0.5, r.vel.angle);
        const c = box(r.pos, 5).isColliding;
        if (c.rect.light_red) {
          play("coin");
          addScore(multiplier, r.pos);
          multiplier++;
          particle(r.pos);
          return true;
        } else if (c.char.a || c.char.b) {
          play("explosion");
          end();
        }
        if (r.pos.y < -50 || r.pos.y > 150) {
          return true;
        }
      });
      wallY += scr;
      color("light_black");
      times(18, (i) => {
        box(3, i * 6 + (wallY % 6), 4);
        box(97, i * 6 + (wallY % 6), 4);
      });
    }
    window.update = update;
  },
  bwalls() {
    title = "B WALLS";

    description = `
    [Tap] Shoot
    `;

    characters = [
      `
      ll
      ll
    rrLLrr
    rrLLrr
      ll
    `,
      `
    l ll l
     lyyl
    lyyyyl
     ylly
     ylly
      ll
    `,
      `
     y
    yyy
    lll
    yyy
    lll
     y
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 19,
    };

    /**
     * @type {{
     * y: number, width: number, interval: number, ox: number, vx: number
     * }[]}
     */
    let walls;
    let nextWallDist;
    let scr;
    let wallTicks;
    let shotY;
    let multiplier;

    function update() {
      if (!ticks) {
        walls = [];
        nextWallDist = 0;
        scr = 0;
        wallTicks = 0;
        shotY = undefined;
        multiplier = 1;
      }
      const wallStopInterval = 120 / sqrt(difficulty);
      const isWallStopping = (wallTicks / wallStopInterval) % 1 > 0.5;
      if (shotY == null && input.isJustPressed) {
        play("powerUp");
        shotY = 90;
        multiplier = 1;
      }
      if (shotY != null) {
        shotY -= sqrt(difficulty) * 3;
        char("c", 50, shotY);
        if (shotY > 66) {
          scr += (shotY - 66) * 0.1;
        }
      }
      if (!isWallStopping) {
        play("hit");
      }
      let maxY = 0;
      remove(walls, (w) => {
        w.y += scr;
        if (w.y > maxY) {
          maxY = w.y;
        }
        if (!isWallStopping) {
          w.ox = (w.ox + w.vx) % (w.width + w.interval);
        }
        let x = w.ox - w.width;
        color("yellow");
        while (x < 99) {
          if (rect(x, w.y, w.width, 5).isColliding.char.c) {
            play("select");
            shotY = undefined;
          }
          x += w.width + w.interval;
        }
        color("black");
        if (char("b", 50, w.y - 3).isColliding.char.c && shotY != null) {
          play("explosion");
          addScore(multiplier, 50, w.y - 3);
          multiplier *= 2;
          return true;
        }
      });
      if (shotY == null) {
        wallTicks++;
      } else if (shotY < -9 || (!isWallStopping && shotY < maxY + 7)) {
        play("select");
        shotY = undefined;
      }
      nextWallDist -= scr;
      if (nextWallDist < 0) {
        const w = rnd(10, 20);
        const i = rnd(20, 40);
        const wall = {
          y: -9 - nextWallDist,
          width: w,
          interval: i,
          ox: rnd(w + i),
          vx: 0,
        };
        let isValid = false;
        for (let i = 0; i < 99; i++) {
          const vx = rnds(5, 10) * sqrt(difficulty);
          if (abs((vx * wallStopInterval * 0.5) % (w + i)) > 19) {
            wall.vx = vx;
            isValid = true;
            break;
          }
        }
        if (!isValid) {
          wall.width = 0;
        }
        walls.push(wall);
        nextWallDist += 11;
      }
      if (maxY < 40) {
        scr += (40 - maxY) * 0.01;
      } else {
        scr *= 0.5;
      }
      scr += difficulty * 0.01;
      color("black");
      if (char("a", 50, 90).isColliding.rect.yellow) {
        play("lucky");
        end();
      }
    }
    window.update = update;
  },
  catapult() {
    title = "CATAPULT";

    description = `
    [Tap] Throw
    `;

    characters = [];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{pos: Vector, width: number, isPassed: boolean}[]} */
    let bars;
    let nextBarDist;
    /**
     * @type {{
     * pos: Vector, vel: Vector, bar: any, barPos: number, grv: number
     * }}
     */
    let ball;
    let baseScore;
    let passedCount;

    function update() {
      if (!ticks) {
        bars = [{ pos: vec(200, 60), width: 20, isPassed: true }];
        nextBarDist = 50;
        ball = {
          pos: vec(200, 60),
          vel: vec(),
          bar: bars[0],
          barPos: -10,
          grv: 0.1,
        };
        baseScore = 1;
        passedCount = 0;
      }
      const ip = input.isPressed;
      let scr = difficulty * 0.05;
      if (ball.pos.x > 30) {
        scr += (ball.pos.x - 30) * 0.1;
      }
      ball.pos.x -= scr;
      if (ball.bar != null) {
        ball.barPos += (ip ? -1 : 1) * difficulty * 0.2;
        if (baseScore > 1) {
          baseScore -= 0.5;
        }
        ball.pos.set(
          vec(ball.bar.pos)
            .addWithAngle(ip ? -PI / 4 : (-PI / 4) * 3, 4)
            .addWithAngle(ip ? -(PI / 4) * 3 : (PI / 4) * 3, ball.barPos)
        );
        if (abs(ball.barPos) > ball.bar.width * 0.65) {
          ball.bar = undefined;
          ball.vel.set();
        } else if (ball.barPos > 0) {
          color(ball.barPos > ball.bar.width * 0.45 ? "light_red" : "light_black");
          let p = vec(ball.bar.pos)
            .addWithAngle(-PI / 4, 4)
            .addWithAngle((-PI / 4) * 3, ball.barPos);
          let v = vec().addWithAngle(-PI / 4, sqrt(ball.barPos) * sqrt(difficulty));
          p.add(v);
          for (let i = 0; i < 99; i++) {
            p.add(v);
            v.y += ball.grv;
            if (i % 5 === 0) {
              box(p, 3);
            }
            if (p.y > 99) {
              break;
            }
          }
          color("black");
          if (input.isJustPressed) {
            play("jump");
            ball.vel
              .set()
              .addWithAngle(-PI / 4, sqrt(ball.barPos) * sqrt(difficulty));
            ball.pos.add(ball.vel);
            ball.bar = undefined;
            passedCount = 0;
          }
        }
      } else {
        ball.pos.add(ball.vel);
        ball.vel.y += ball.grv;
        baseScore += ball.vel.x * 0.1;
      }
      if (input.isJustPressed) {
        play("laser");
      }
      box(ball.pos, 5);
      if (ball.pos.y > 99 || ball.pos.x < 0) {
        play("explosion");
        end();
      }
      remove(bars, (b) => {
        b.pos.x -= scr;
        if (
          bar(b.pos, b.width, 3, ip ? PI / 4 : -PI / 4).isColliding.rect.black &&
          ball.bar == null
        ) {
          play("powerUp");
          addScore(ceil(baseScore), ball.pos);
          const p = vec(b.pos).addWithAngle(ip ? -PI / 4 : (-PI / 4) * 3, 4);
          ball.bar = b;
          ball.barPos = clamp(
            p.distanceTo(ball.pos) * (ball.pos.x > p.x ? -1 : 1),
            -b.width * 0.4,
            b.width * 0.4
          );
          ball.grv = 0.1 * difficulty;
          b.isPassed = true;
        }
        if (!b.isPassed && b.pos.x + b.width * 0.5 < ball.pos.x) {
          play("coin");
          b.isPassed = true;
          passedCount++;
          baseScore += passedCount * 10;
          addScore(passedCount * 10, b.pos);
        }
        return b.pos.x < -b.width / 2;
      });
      nextBarDist -= scr;
      if (nextBarDist < 0) {
        const width = rnd(20, 30);
        bars.push({
          pos: vec(200 + width / 2, rnd(50, 90)),
          width,
          isPassed: false,
        });
        nextBarDist += width / 2 + rnd(30, 50);
      }
      text(`+${ceil(baseScore)}`, 3, 9);
    }
    window.update = update;
  },
  catep() {
    title = "CATE P";

    description = `
    [Tap]
     Turn & Shot
    `;

    characters = [
      `
     llll
    llllll
    lllrrr
    lllrrr
    llllll
     llll
    `,
      `
     llll
    llllll
    lll
    lll
    llllll
     llll
    `,
      `
    l ll
        l
    lllll
        l
    l ll
    `,
    ];

    options = {
      theme: "pixel",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 11,
    };

    /** @type { {pos: Vector, angle: number, speed: number, ticks: number, isAppearing}[] } */
    let cates;
    /** @type { {pos: Vector, angle: number, speed: number, ticks: number, count: number} } */
    let appCate;
    /** @type { {pos: Vector, angle: number, speed: number, ticks: number, isAppearing} } */
    let appearingCate;
    let appCateTicks;
    /** @type { {pos: Vector, angle: number } } */
    let player;
    /** @type { {pos: Vector, angle: number, multiplier: number } } */
    let shot;

    const angleVec = [
      vec(1, 0),
      vec(0.7, 0.7),
      vec(0, 1),
      vec(-0.7, 0.7),
      vec(-1, 0),
      vec(-0.7, -0.7),
      vec(0, -1),
      vec(0.7, -0.7),
    ];

    function update() {
      if (!ticks) {
        cates = [];
        appCateTicks = 0;
        appearingCate = undefined;
        player = { pos: vec(50, 50), angle: 0 };
        shot = undefined;
      }
      color("light_blue");
      rect(0, 0, 99, 6);
      rect(0, 93, 99, 6);
      rect(0, 6, 6, 87);
      rect(93, 6, 6, 87);
      if ((ticks && input.isJustPressed) || !player.pos.isInRect(9, 9, 82, 82)) {
        if (shot == null && input.isJustPressed) {
          play("powerUp");
          shot = { pos: vec(player.pos), angle: player.angle, multiplier: 1 };
        }
        player.pos.clamp(9, 90, 9, 90);
        player.angle = wrap(player.angle + 2, 0, 8);
      }
      player.pos.add(vec(angleVec[player.angle]).mul(difficulty * 0.2));
      color("black");
      char(shot == null ? "a" : "b", player.pos, { rotation: player.angle / 2 });
      if (shot != null) {
        if (!shot.pos.isInRect(9, 9, 82, 82)) {
          shot = undefined;
        } else {
          shot.pos.add(vec(angleVec[shot.angle]).mul(difficulty * 1.5));
          char("c", shot.pos, { rotation: shot.angle / 2 });
        }
      }
      if (appCateTicks <= 0) {
        appCate = {
          pos: vec(rnd(9, 90), rnd() < 0.5 ? -3 : 103),
          angle: 0,
          speed: rnd(1, difficulty) * 0.2,
          ticks: rnd(999),
          count: rndi(5, 9),
        };
        if (rnd() < 0.5) {
          appCate.pos.swapXy();
        }
        appCate.angle =
          appCate.pos.x > 99
            ? 4
            : appCate.pos.y > 99
            ? 6
            : appCate.pos.x < 0
            ? 0
            : 2;
        appCateTicks = rnd(60, 90) / difficulty;
      }
      appCate.ticks += appCate.speed;
      if (appCate.count <= 0) {
        appCateTicks--;
      }
      if (appearingCate != null) {
        if (appearingCate.pos.isInRect(3, 3, 94, 94)) {
          appearingCate = undefined;
        }
      }
      if (appCate.count > 0 && appearingCate == null) {
        play("laser");
        const c = {
          pos: vec(appCate.pos),
          angle: appCate.angle,
          speed: appCate.speed,
          ticks: appCate.ticks,
          isAppearing: true,
        };
        cates.push(c);
        appearingCate = c;
        appCate.count--;
      }
      cates = cates.filter((c) => {
        const av = angleVec[c.angle];
        c.pos.add(av.x * c.speed, av.y * c.speed);
        if (c.isAppearing) {
          c.isAppearing = !c.pos.isInRect(9, 9, 81, 81);
        } else {
          let hitCount = 0;
          if (c.pos.x < 9 || c.pos.x > 90) {
            hitCount++;
          }
          if (c.pos.y < 9 || c.pos.y > 90) {
            hitCount++;
          }
          if (hitCount === 1) {
            c.angle = wrap(c.angle + 3, 0, 8);
            c.pos.clamp(9, 90, 9, 90);
          } else if (hitCount === 2) {
            c.angle = wrap(c.angle + 4, 0, 8);
            c.pos.clamp(9, 90, 9, 90);
          }
        }
        c.ticks += c.speed;
        let t = wrap(c.ticks, 0, 8);
        const lo = t < 4 ? (5 * t) / 5 - 2 : (5 * (8 - t)) / 5 - 2;
        const o = vec(3, 0).rotate((c.angle * PI) / 4 + PI / 2);
        const o2 = vec(lo, 0).rotate((c.angle * PI) / 4);
        color("red");
        box(vec(c.pos).add(o).add(o2), 2, 2);
        box(vec(c.pos).sub(o).sub(o2), 2, 2);
        color("green");
        const cc = box(c.pos, 5, 5).isColliding.char;
        if (cc.c) {
          play("coin");
          addScore(shot.multiplier, c.pos);
          particle(c.pos, 9, sqrt(shot.multiplier));
          shot.multiplier++;
          if (c === appearingCate) {
            appearingCate = undefined;
          }
          return false;
        }
        if (cc.a || cc.b) {
          play("explosion");
          end();
        }
        return true;
      });
    }
    window.update = update;
  },
  chargebeam() {
    title = "CHARGE BEAM";

    description = `
    [Tap]     Shot
    [Hold]    Charge
    [Release] Fire
    `;

    characters = [
      `
    rllbb
    lllccb
    llyl b
    `,
      `
      r rr
    rrrrrr
      grr
      grr
    rrrrrr
      r rr
    `,
      `
     LLLL
    LyyyyL
    LyyyyL
    LyyyyL
    LyyyyL
     LLLL
    `,
      `
       bbb
      bccb
    bbllcb
    bcllcb
      bccb
       bbb
    `,
      `
    l llll
    l llll
    `,
    ];

    options = {
      viewSize: { x: 200, y: 60 },
      theme: "pixel",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 1,
    };

    /** @type {{x: number, size: number, type: "enemy" | "coin"}[]} */
    let objs;
    let nextObjDist;
    let inhalingCoins;
    let coinMultiplier;
    let coinPenaltyMultiplier;
    let enemyMultiplier;
    let shotX;
    let shotSize;
    let charge;
    let penaltyVx;
    let prevType;

    function update() {
      if (!ticks) {
        objs = [{ x: 150, size: 1, type: "enemy" }];
        for (let i = 0; i < 3; i++) {
          objs.push({ x: 160 + i * 10, size: 1, type: "coin" });
        }
        nextObjDist = 30;
        inhalingCoins = [];
        coinMultiplier = enemyMultiplier = coinPenaltyMultiplier = 1;
        shotX = shotSize = undefined;
        charge = 0;
        penaltyVx = 0;
        prevType = "coin";
      }
      if (shotX == null) {
        text("BEAM", 30, 55);
        if (input.isPressed && charge < 99) {
          play("hit");
          charge += difficulty * 1.5;
          color("cyan");
          let c = charge;
          let x = 60;
          if (c < 25) {
            rect(x, 53, c, 5);
            shotSize = 1;
          } else {
            rect(x, 53, 25, 5);
            c -= 25;
            x += 27;
            shotSize = 1;
            while (c > 9) {
              rect(x, 53, 9, 5);
              x += 11;
              c -= 9;
              shotSize++;
            }
            rect(x, 53, c, 5);
            shotSize++;
          }
          color("black");
        } else if (charge > 0) {
          play("laser");
          shotX = 10;
          charge = 0;
          coinMultiplier = enemyMultiplier = coinPenaltyMultiplier = 1;
        }
      }
      if (shotX != null) {
        shotX += difficulty * 2.5;
        let x = shotX;
        if (shotSize === 1) {
          char("e", shotX, 30);
        } else {
          for (let i = 0; i < shotSize; i++) {
            if (shotSize % 2 === 1 && i === 0) {
              char("d", x, 30);
              x += 6;
            } else {
              if (i % 2 === shotSize % 2) {
                char("d", x, 27);
              } else {
                char("d", x, 33);
                x += 6;
              }
            }
          }
        }
        if (shotX > 203) {
          shotX = undefined;
        }
      }
      penaltyVx -= 0.02;
      if (penaltyVx < 0) {
        penaltyVx = 0;
      }
      const vx = (-difficulty - penaltyVx) * 0.5;
      color("red");
      for (let i = 0; i < ceil(penaltyVx * 2 + 0.1); i++) {
        text("<", i * 6 + 3, 48);
      }
      color("black");
      nextObjDist += vx;
      if (nextObjDist < 0) {
        const type = prevType !== "coin" && rnd() < 0.5 ? "coin" : "enemy";
        prevType = type;
        const c = rndi(3, 9);
        let x = 200;
        if (type === "coin") {
          for (let i = 0; i < c; i++) {
            objs.push({ x, size: 1, type: "coin" });
            x += 10;
          }
        } else {
          for (let i = 0; i < c; i++) {
            const size = rnd() < 0.3 ? rndi(2, 6) : 1;
            objs.push({
              x,
              size,
              type: "enemy",
            });
            x += 10 + ceil((size - 1) / 2) * 6;
          }
        }
        x += 10;
        nextObjDist = x - 200;
      }
      let minCoinX = 999;
      let minEnemyX = 999;
      objs = objs.filter((o) => {
        o.x += vx;
        if (o.type === "coin") {
          if (o.x < minCoinX) {
            minCoinX = o.x;
          }
        } else {
          if (o.x < minEnemyX) {
            minEnemyX = o.x;
          }
        }
        if (o.type === "coin") {
          const c = char("c", o.x, 30).isColliding.char;
          if (c.d || c.e) {
            addCoinPenalty(o, c);
            return false;
          }
          if (c.b || c.c) {
            return false;
          }
        } else {
          let x = o.x;
          let c = {};
          for (let i = 0; i < o.size; i++) {
            if (o.size % 2 === 1 && i === 0) {
              c = { ...c, ...char("b", x, 30).isColliding.char };
              x += 6;
            } else {
              if (i % 2 === o.size % 2) {
                c = { ...c, ...char("b", x, 27).isColliding.char };
              } else {
                c = { ...c, ...char("b", x, 33).isColliding.char };
                x += 6;
              }
            }
          }
          if (c.d || c.e) {
            play("explosion");
            if (c.e) {
              shotX = undefined;
            }
            if (o.size <= shotSize) {
              particle(o.x, 30, o.size * 3);
              addScore(enemyMultiplier * o.size, o.x, 30);
              enemyMultiplier++;
              if (o.size > 1) {
                shotSize -= o.size;
                if (shotSize <= 0) {
                  shotX = undefined;
                }
              }
              return false;
            } else {
              o.size -= shotSize;
              shotX = undefined;
            }
          }
          if (c.b || c.c) {
            return false;
          }
        }
        return true;
      });
      if (minCoinX > 200 && minEnemyX > 200) {
        nextObjDist = 0;
      }
      if (minCoinX < minEnemyX) {
        objs = objs.filter((o) => {
          if (o.type === "coin" && o.x < minEnemyX) {
            inhalingCoins.push({ x: o.x, vx: -1 });
            return false;
          }
          return true;
        });
      }
      if (char("a", 10, 30).isColliding.char.b) {
        play("lucky");
        end();
      }
      inhalingCoins = inhalingCoins.filter((o) => {
        o.x += o.vx;
        o.vx -= 0.1;
        const c = char("c", o.x, 30).isColliding.char;
        if (c.d || c.e) {
          addCoinPenalty(o, c);
          return false;
        }
        if (o.x < 10) {
          play("coin");
          addScore(coinMultiplier, 10 + sqrt(coinMultiplier) * 4, 30);
          if (coinMultiplier < 64) {
            coinMultiplier *= 2;
          }
          return false;
        }
        return true;
      });

      function addCoinPenalty(o, c) {
        play("powerUp");
        particle(o.x, 30, 9, 5);
        if (c.e) {
          shotX = undefined;
        }
        addScore(-coinPenaltyMultiplier, o.x + sqrt(coinPenaltyMultiplier) * 4, 50);
        if (coinPenaltyMultiplier < 64) {
          coinPenaltyMultiplier *= 2;
        }
        penaltyVx += 0.5;
      }
    }
    window.update = update;
  },
  colorroll() {
    title = "COLOR ROLL";

    description = `
    [Tap] Shoot
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 9,
    };

    /** @type {{x: number, y: number, vx: number, bars: {width: number, color: Color}[]}[]} */
    let lanes;
    let laneY;
    let shotY;
    let hitColor;
    let laneCount;
    let baseMultiplier;
    let multiplier;
    let penalty;
    const colors = ["red", "green", "blue", "yellow"];
    const laneHeight = 7;

    function update() {
      if (!ticks) {
        lanes = [];
        shotY = undefined;
        hitColor = undefined;
        laneCount = 2;
        times(laneCount, () => addLane());
        baseMultiplier = 0;
        multiplier = 1;
        penalty = 1;
      }
      let sy = 97;
      if (shotY != null) {
        shotY -= sqrt(difficulty) * 3;
        sy = shotY;
      } else {
        hitColor = undefined;
        if (input.isJustPressed) {
          play("laser");
          multiplier = 1;
          shotY = sy;
          laneY += 2 * penalty * sqrt(sqrt(difficulty));
        }
      }
      color(hitColor == null ? "black" : hitColor);
      rect(49, sy, 3, 99 - sy);
      const my = laneHeight * laneCount;
      laneY += sqrt(difficulty) * 0.005;
      if (laneY < my) {
        laneY += (my - laneY) * 0.2;
      }
      let ly = laneY;
      remove(lanes, (l) => {
        l.x = wrap(l.x + l.vx, 0, 99);
        l.y += (ly - l.y) * 0.2;
        let x = l.x;
        let isRemoved = false;
        let isShotRemoved = false;
        l.bars.forEach((b) => {
          color(b.color);
          let c;
          if (x + b.width < 99) {
            c = rect(x, l.y, b.width - 1, -laneHeight + 1).isColliding.rect;
          } else {
            c = rect(x, l.y, 99 - x, -laneHeight + 1).isColliding.rect;
            c = {
              ...c,
              ...rect(0, l.y, b.width - (99 - x) - 1, -laneHeight + 1).isColliding
                .rect,
            };
          }
          if (c.black) {
            hitColor = b.color;
            isRemoved = true;
          } else if (hitColor != null) {
            if (c[b.color]) {
              isRemoved = true;
            } else if (c.red || c.green || c.blue || c.yellow) {
              isShotRemoved = true;
            }
          }
          x = wrap(x + b.width, 0, 99);
        });
        ly -= laneHeight;
        if (isShotRemoved) {
          play("hit");
          shotY = undefined;
          penalty = clamp(penalty * (3 / multiplier), 1, 4);
        } else if (isRemoved) {
          play("coin");
          addScore(multiplier * pow(2, baseMultiplier), 50, l.y);
          laneY -= multiplier;
          multiplier *= 2;
          return true;
        }
      });
      if (lanes.length === 0) {
        play("powerUp");
        shotY = undefined;
        laneCount++;
        if (laneCount > clamp(5 + baseMultiplier, 1, 10)) {
          baseMultiplier = clamp(baseMultiplier + 1, 1, 9);
          laneCount = 2;
        }
      }
      if (shotY == null) {
        times(laneCount - lanes.length, () => addLane());
        if (shotY == null && lanes[0].y > 97) {
          play("explosion");
          end();
        }
      }

      function addLane() {
        play("select");
        const x = rnd(99);
        const vx = rnds(0.5, 1) * sqrt(difficulty);
        if (lanes.length === 0) {
          laneY = 0;
          lanes.push({ x, y: 0, vx, bars: addBars() });
        } else {
          lanes.push({
            x,
            y: -lanes.length * laneHeight,
            vx,
            bars: addBars(lanes[lanes.length - 1].bars),
          });
        }
      }

      function addBars(prevBars) {
        let cs =
          prevBars != null
            ? prevBars.map((b) => b.color)
            : [colors[rndi(colors.length)]];
        if (cs.length === 1 || (cs.length < 4 && rnd() < 0.5)) {
          cs.push(colors[rndi(colors.length)]);
        } else {
          cs.splice(rndi(colors.length), 1);
        }
        let lx = 99;
        let x = rnd(99);
        const cc = cs.length;
        return cs.map((c, i) => {
          const width = i === cc - 1 ? lx : (99 / cc) * rnd(0.8, 1.2);
          lx -= width;
          x = wrap(x + width, 0, 99);
          return { x, width, color: c };
        });
      }
    }
    window.update = update;
  },
  counterb() {
    title = "COUNTER B";

    description = `
    [Hold] Beam
    `;

    characters = [];

    options = {
      theme: "pixel",
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 10,
    };

    /** @type {{pos: Vector, angle: number, speed: number, beamLength: number}[]} */
    let enemies;
    let nextEnemyTicks;
    /**
     * @type {{
     * pos: Vector, speed: number, beamLength: number, baseX: number,
     * invincibleTicks: number
     * }}
     */
    let player;
    /** @type {{pos: Vector, radius: number, enemy: any}} */
    let counter;
    let scrX;
    let multiplier;

    function update() {
      if (!ticks) {
        player = {
          pos: vec(20, 60),
          speed: 0,
          beamLength: 0,
          baseX: 30,
          invincibleTicks: 0,
        };
        enemies = [
          { pos: vec(205, player.pos.y), angle: PI, speed: 0.5, beamLength: 0 },
        ];
        nextEnemyTicks = 9;
        counter = { pos: undefined, radius: 0, enemy: undefined };
        multiplier = 1;
        scrX = 0;
      }
      const scr = (player.pos.x - player.baseX) * 0.1;
      player.baseX += (30 - player.baseX) * 0.001;
      if (player.pos.x < 0) {
        play("explosion");
        player.pos.x = 0;
        end();
      }
      color("yellow");
      rect(0, 90, 200, 10);
      scrX = wrap(scrX - scr, 0, 200);
      color("white");
      rect(scrX, 90, 2, 10);
      const beamSpeed = 4 * sqrt(difficulty);
      player.speed +=
        ((input.isPressed ? 0.2 : 2) * sqrt(sqrt(difficulty)) - player.speed) * 0.2;
      player.pos.x += player.speed - scr;
      if (counter.pos == null) {
        if (input.isPressed) {
          if (player.beamLength <= 0) {
            play("select");
            color("cyan");
            particle(player.pos, 20, 3, 0, 0.3);
          }
          player.beamLength = clamp(player.beamLength + beamSpeed, 0, 300);
        } else {
          player.beamLength = 0;
        }
      } else {
        player.beamLength = counter.pos.x - player.pos.x;
        if (player.beamLength < 0 && counter.enemy != null) {
          counter.enemy.beamLength = -9999;
          counter.enemy = undefined;
        }
      }
      if (player.beamLength > 0) {
        color("light_cyan");
        rect(player.pos.x, player.pos.y - 1, player.beamLength, 3);
        color("cyan");
        box(player.pos.x + player.beamLength, player.pos.y, 5);
      }
      if (counter.pos != null) {
        counter.pos.x -= scr;
        color("purple");
        arc(counter.pos, counter.radius, 6, ticks * 0.1, ticks * 0.1 + PI * 2);
        particle(counter.pos, 1, counter.radius * 0.1);
        if (counter.enemy == null) {
          counter.radius -= sqrt(difficulty) * 2;
          if (counter.radius < 1) {
            counter.pos = undefined;
          }
        } else {
          counter.radius = clamp(
            counter.radius + (input.isPressed ? 1 : -2) * sqrt(difficulty),
            0,
            30
          );
          if (counter.radius < 1) {
            if (counter.enemy != null) {
              counter.enemy.beamLength = -9999;
            }
            counter.pos = undefined;
          }
        }
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        const pos = rnd() < 0.6 ? vec(rnd(150, 300), -5) : vec(205, rnd(85));
        const tp =
          rnd() < 0.05
            ? vec(player.pos.x + 9, player.pos.y)
            : vec(pos.x - rnd(30, 150), player.pos.y);
        enemies.push({
          pos,
          angle: pos.angleTo(tp),
          speed: rnd(1, sqrt(difficulty)),
          beamLength: -rnd(sqrt(difficulty) * 20),
        });
        nextEnemyTicks = rnd(30, 40) / difficulty;
      }
      remove(enemies, (e) => {
        e.pos.addWithAngle(e.angle, e.speed);
        e.pos.x -= scr;
        if (counter.enemy === e && counter.pos != null) {
          e.beamLength = e.pos.distanceTo(counter.pos);
          e.speed *= 0.8;
        } else {
          e.beamLength += beamSpeed * 0.2;
          if (e.beamLength - beamSpeed * 0.3 < 0 && e.beamLength >= 0) {
            play("laser");
            color("red");
            particle(e.pos, 9, 3, e.angle, 0.5);
          }
        }
        if (e.beamLength > 0) {
          color("light_red");
          const bp = vec(e.pos).addWithAngle(e.angle, e.beamLength);
          line(e.pos, bp);
          color("red");
          const c = box(bp, 5).isColliding.rect;
          if (counter.pos == null && c.cyan) {
            play("powerUp");
            multiplier = 1;
            counter.pos = vec(player.pos.x + player.beamLength, player.pos.y);
            counter.enemy = e;
            counter.radius = 1;
            color("purple");
            particle(counter.pos, 30, 5);
          }
          if (counter.enemy !== e && (c.purple || bp.y > 90 || bp.x < -99)) {
            e.beamLength = -9999;
          }
        }
        color("black");
        bar(vec(e.pos).addWithAngle(e.angle + (PI / 5) * 4, 3), 1, 2, e.angle);
        const c = bar(e.pos, 2, 3, e.angle).isColliding.rect;
        if (c.purple || c.light_cyan) {
          if (c.purple) {
            play("coin");
            addScore(multiplier, e.pos);
            if (multiplier < 64) {
              multiplier *= 2;
            }
          } else {
            play("hit");
          }
          particle(e.pos);
          if (counter.enemy === e) {
            counter.enemy = undefined;
          }
          return true;
        }
        if (e.beamLength < -999) {
          if (e.speed < 1) {
            e.speed += (1 - e.speed) * 0.1;
          }
          if (e.angle > 0) {
            e.angle += (PI - e.angle) * 0.05;
          }
        }
        return e.pos.x < -5;
      });
      color(
        player.invincibleTicks > 0 && player.invincibleTicks % 10 < 5
          ? "transparent"
          : "blue"
      );
      box(vec(player.pos).addWithAngle(-(PI / 5) * 4, 3), 3, 2);
      player.invincibleTicks--;
      if (
        box(player.pos, 5, 3).isColliding.rect.light_red &&
        player.invincibleTicks < 0 &&
        !(
          counter.pos != null &&
          counter.pos.distanceTo(player.pos) < counter.radius + 9
        )
      ) {
        play("explosion");
        particle(player.pos, 50, 4);
        player.baseX -= 10;
        player.pos.x -= 10;
        player.invincibleTicks = 60;
      }
    }
    window.update = update;
  },
  dfight() {
    title = "D FIGHT";

    description = `
    [Slide] Move
    `;

    characters = [
      `
     l
    llll
     l
    l l
    l  l
    `,
      `
     l
    llll
     l
      l
     l
    `,
      `
     ll
    llllll
     ll
     ll
    ll ll
    ll  ll
    `,
      `
     ll
    llllll
     ll
     ll
      ll
     ll
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 800,
    };

    /** @type {{x: number}[]} */
    let domes;
    let nextDomeDist;
    /**
     * @type {{
     * pos: Vector, vel: Vector, target: any, targetDistance: number,
     * aimLength: number, fireLength: number,
     * moveTicks: number, mirrorX: 1 | -1,
     * type: "player" | "ally" | "enemy", isAlive: boolean
     * }[]}
     */
    let agents;
    let nextAllyAgentTicks;
    let nextEnemyAgentTicks;
    let enemyCount;
    let allyCount;
    const domeRadius = 40;
    const maxAimDistance = 99;

    function update() {
      if (!ticks) {
        domes = [{ x: 100 }];
        nextDomeDist = 0;
        agents = [
          {
            pos: vec(99, 87),
            vel: vec(),
            target: undefined,
            targetDistance: 0,
            aimLength: 0,
            fireLength: 0,
            moveTicks: 0,
            mirrorX: 1,
            type: "player",
            isAlive: true,
          },
        ];
        nextAllyAgentTicks = 9;
        nextEnemyAgentTicks = 0;
        enemyCount = allyCount = 0;
      }
      const sd = sqrt(difficulty);
      const scr = sd * 0.2;
      nextDomeDist -= scr;
      if (nextDomeDist < 0) {
        domes.push({ x: 200 + domeRadius });
        nextDomeDist += rnd(70, 150);
      }
      color("yellow");
      remove(domes, (d) => {
        d.x -= scr;
        arc(d.x, 90, domeRadius, 3, PI, PI * 2);
        return d.x < -domeRadius;
      });
      color("light_black");
      rect(0, 90, 200, 10);
      nextAllyAgentTicks--;
      if (nextAllyAgentTicks < 0) {
        addAgent("ally");
        allyCount++;
        nextAllyAgentTicks = (rnd(120, 150) * allyCount) / sd;
      }
      if (enemyCount === 0) {
        nextEnemyAgentTicks = 0;
      }
      nextEnemyAgentTicks--;
      if (nextEnemyAgentTicks < 0) {
        addAgent("enemy");
        enemyCount++;
        nextEnemyAgentTicks += (rnd(60, 80) * enemyCount) / sd;
      }
      allyCount = enemyCount = 0;
      const p = vec();
      agents.forEach((a) => {
        if (a.type === "player") {
          a.pos.x += (clamp(input.pos.x, 3, 197) - a.pos.x) * 0.2;
        } else {
          if (a.type === "ally") {
            allyCount++;
          } else {
            enemyCount++;
          }
          a.vel.y += difficulty * 0.05;
          if (a.pos.x < 3 && a.vel.x < 0) {
            a.pos.x = 3;
            a.vel.x *= -1;
          }
          if (a.pos.x > 197 && a.vel.x > 0) {
            a.pos.x = 197;
            a.vel.x *= -1;
          }
          if (a.pos.y >= 87) {
            a.pos.y = 87;
            a.vel.y = 0;
            if (rnd() < 0.01) {
              a.vel.y = -rnd(3, 6) * sd;
            }
          }
        }
        a.pos.add(a.vel);
        a.vel.mul(0.9);
        if (a.target == null) {
          a.target = getNearest(a);
          return;
        }
        const d = a.pos.distanceTo(a.target.pos);
        const an = a.pos.angleTo(a.target.pos);
        a.mirrorX = abs(an) < PI / 2 ? 1 : -1;
        if (!a.target.isAlive || d > maxAimDistance) {
          a.target = undefined;
          a.aimLength = a.fireLength = 0;
          return;
        }
        if (a.type !== "player") {
          let vx = -1;
          if (a.pos.x > a.target.pos.x) {
            vx *= -1;
          }
          if (d > a.targetDistance) {
            vx *= -1;
          }
          a.vel.x += vx * sd * 0.1;
        }
        if (a.fireLength > 0) {
          const pl = a.fireLength;
          a.fireLength += sd * 3;
          color(a.type === "enemy" ? "red" : "blue");
          const c = bar(
            p.set(a.pos).addWithAngle(an, a.fireLength),
            9,
            4,
            an,
            1
          ).isColliding;
          a.aimLength = d;
          if (c.rect.yellow || p.y > 90 || a.fireLength > maxAimDistance) {
            a.fireLength = a.aimLength = 0;
            if (c.rect.yellow) {
              play("hit");
              particle(p, 9, 3, an, 0.3);
            }
          }
        } else {
          a.aimLength +=
            sd *
            (a.type === "enemy" ? 0.4 : a.type === "ally" ? 0.2 : 0.9) *
            d *
            0.03;
          if (a.aimLength > d) {
            play("laser");
            a.fireLength = 5;
          }
          color(a.type === "enemy" ? "red" : a.type === "ally" ? "blue" : "green");
          text("x", p.set(a.pos).addWithAngle(an, a.aimLength));
          color(a.type === "enemy" ? "light_red" : "light_blue");
          bar(a.pos, a.aimLength, 1, an, 0);
        }
      });
      remove(agents, (a) => {
        color(a.type === "enemy" ? "purple" : a.type === "ally" ? "blue" : "green");
        a.moveTicks++;
        const c = char(
          addWithCharCode(
            a.type === "player" ? "c" : "a",
            a.pos.y < 87 ? 0 : floor(a.moveTicks / 15) % 2
          ),
          a.pos,
          { mirror: { x: a.mirrorX } }
        ).isColliding.rect;
        if (a.type === "enemy" && c.blue) {
          play("powerUp");
          particle(a.pos);
          addScore(1);
          a.isAlive = false;
          return true;
        }
        if (a.type === "ally" && c.red) {
          play("coin");
          particle(a.pos);
          a.isAlive = false;
          return true;
        }
        if (a.type === "player" && c.red) {
          play("explosion");
          end();
        }
      });

      function addAgent(type) {
        const x = rnd() < 0.3 ? -3 : 203;
        agents.push({
          pos: vec(x, 87),
          vel: vec((x < 0 ? 1 : -1) * sd),
          target: undefined,
          targetDistance: rnd(30, 60),
          aimLength: 0,
          fireLength: 0,
          moveTicks: 0,
          mirrorX: x < 0 ? 1 : -1,
          type,
          isAlive: true,
        });
      }

      function getNearest(a) {
        let nd = maxAimDistance;
        let n;
        agents.forEach((aa) => {
          if (a === aa) {
            return;
          }
          if (
            (a.type === "player" || a.type === "ally") &&
            (aa.type === "player" || aa.type === "ally")
          ) {
            return;
          }
          if (a.type === "enemy" && aa.type === "enemy") {
            return;
          }
          const d = a.pos.distanceTo(aa.pos);
          if (d < nd) {
            nd = d;
            n = aa;
          }
        });
        return n;
      }
    }
    window.update = update;
  },
  divarr() {
    title = "DIVARR";

    description = `
    [Tap] Fire /
          Split
    `;

    characters = [
      `
    yy
     yy
    llllll
    llllll
     yy
    yy
    `,
      `
      rr
      ll
     llll
      ll
    y ll y
    yyyyyy
    `,
      `
       rr
      p
     llll
    ll lll
    l llll
     llll
    `,
      `
     yy
    yggy
     bb
    y  y
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 3,
    };

    let shots;
    const w = [vec(1, 0), vec(0, 1), vec(-1, 0), vec(0, -1)];
    let fallings;
    let fallingAddingTicks;
    let humanAddingCount;
    let firstHumanCount;

    function update() {
      if (!ticks) {
        shots = [];
        fallings = [];
        fallingAddingTicks = 0;
        humanAddingCount = 3;
        firstHumanCount = 120;
      }
      const df = sqrt(difficulty);
      rect(0, 90, 99, 9);
      char("b", 50, 87);
      if (input.isJustPressed) {
        if (shots.length === 0) {
          play("laser");
          shots = [
            {
              pos: vec(50, 85),
              angle: 3,
              cc: 0,
            },
          ];
        } else {
          play("select");
          const ns = [];
          shots.forEach((s) => {
            if (shots.length < 16) {
              ns.push({ pos: vec(s.pos), angle: wrap(s.angle - 1, 0, 4), cc: 0 });
              ns.push({ pos: vec(s.pos), angle: wrap(s.angle + 1, 0, 4), cc: 0 });
            } else {
              ns.push({ pos: vec(s.pos), angle: wrap(s.angle + 1, 0, 4), cc: 0 });
            }
          });
          shots = ns;
        }
      }
      shots = shots.filter((s) => {
        s.pos.add(vec(w[s.angle]).mul(df));
        if (!s.pos.isInRect(-2, -2, 104, 90)) {
          return false;
        }
        if (char("a", s.pos, { rotation: s.angle }).isColliding.char.a) {
          s.cc++;
          if (s.cc > 8) {
            return false;
          }
        } else {
          s.cc = 0;
        }
        return true;
      });
      fallingAddingTicks--;
      if (fallingAddingTicks < 0) {
        humanAddingCount--;
        const f = {
          pos: vec(rnd(9, 90), -3),
          vel: vec(),
          isHuman: humanAddingCount < 0,
        };
        if (f.isHuman && firstHumanCount > 0) {
          f.pos.x = 25;
        }
        const t = vec(clamp(f.pos.x + rnds(clamp(df * 10, 0, 50)), 9, 90), 90)
          .sub(f.pos)
          .normalize();
        f.vel = t
          .mul(1 + rnd(df))
          .mul(0.1)
          .mul(f.isHuman ? 1.6 : 1);
        fallings.push(f);
        if (humanAddingCount < 0) {
          humanAddingCount = rndi(3, 15);
        }
        fallingAddingTicks += rnd(60, 80) / difficulty;
      }
      fallings = fallings.filter((f) => {
        f.pos.add(f.vel);
        if (f.isHuman && (firstHumanCount > 0 || f.pos.y < 8)) {
          firstHumanCount--;
          text("Don't", f.pos.x - 10, f.pos.y + 6);
          text("hit me !", f.pos.x - 15, f.pos.y + 12);
        }
        if (f.isHuman && f.pos.y < 20) {
          color("light_black");
          char("d", f.pos);
          color("black");
        } else {
          if (char(f.isHuman ? "d" : "c", f.pos).isColliding.char.a) {
            if (f.isHuman) {
              play("lucky");
              color("red");
              text("X", f.pos);
              color("black");
              end();
            } else {
              play("hit");
              color("red");
              particle(f.pos, 20, 2);
              color("black");
              addScore(shots.length, f.pos);
            }
            return false;
          }
        }
        if (f.pos.y > 88) {
          if (f.isHuman) {
            play("powerUp");
            addScore(100, f.pos);
          } else {
            play("explosion");
            color("red");
            text("X", f.pos);
            color("black");
            end();
          }
          return false;
        }
        return true;
      });
    }
    window.update = update;
  },
  dlaser() {
    title = "D LASER";

    description = `
    [Tap]  Turn
    [Hold] Stop
    `;

    characters = [
      `
     ll
    ll
     l
     ll
    l
    `,
      `
     ll
    ll
     l
    ll
      l
    `,
      `
    l l l
     lll
      l
     l l
    l   l
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{pos: Vector, isHit: boolean}[]} */
    let lasers;
    let laserCount;
    let lcv;
    let lcVv;
    /** @type {{pos: Vector, tx: number}[]} */
    let shields;
    let nextShieldDist;
    /** @type {{pos: Vector, vx: -1 | 1, ticks: number, dist: number}} */
    let player;
    let scrY;
    const laserFireY = 10;

    function update() {
      if (!ticks) {
        lasers = [];
        laserCount = 0;
        lcv = 0;
        lcVv = 0;
        shields = [];
        nextShieldDist = 0;
        scrY = 80;
        player = { pos: vec(50, 90), vx: 1, ticks: 0, dist: 0 };
      }
      const scr =
        sqrt(difficulty) * 0.05 +
        (player.pos.y < scrY ? (scrY - player.pos.y) * 0.1 : 0);
      scrY += (80 - scrY) * 0.001;
      nextShieldDist -= scr;
      if (nextShieldDist < 0) {
        play("hit");
        const tx = rndi(10) * 10 + 5;
        shields.push({ pos: vec(tx < 50 ? 0 : 99, 15), tx });
        nextShieldDist += rnd(9, 36);
      }
      remove(shields, (s) => {
        s.pos.y += scr;
        if (abs(s.pos.x - s.tx) < 1) {
          s.pos.x = s.tx;
          color("blue");
        } else {
          s.pos.x += (s.tx - s.pos.x) * 0.2;
          color("light_blue");
        }
        box(s.pos, 8, 4);
        color("black");
        char("c", s.pos.x, s.pos.y + 4);
        return s.pos.y > 99;
      });
      if (laserCount > 10) {
        laserCount += sqrt(difficulty) * 9;
        if (lasers.length === 0) {
          play("powerUp");
          lasers = times(10, (i) => {
            return { pos: vec(i * 10, 10), isHit: false };
          });
        }
        play("laser");
        if (laserCount > 199) {
          play("coin");
          addScore(
            ceil(player.dist * sqrt(player.dist) * sqrt(difficulty) * 0.1),
            player.pos
          );
          resetLaser();
        }
      } else {
        lcVv += rnds(sqrt(difficulty)) * 0.0001;
        lcv += lcVv;
        if ((lcv < 0 && lcVv < 0) || (lcv > sqrt(difficulty) * 0.2 && lcVv > 0)) {
          lcVv = -lcVv;
          lcv *= rnd(0.2, 1.5);
        }
        laserCount += lcv;
      }
      color("light_red");
      rect(0, 9, 100, 1);
      color("red");
      rect(0, 0, 100, laserCount < 10 ? laserCount : 10);
      lasers.forEach((l) => {
        if (l.isHit) {
          l.pos.y += scr;
        } else {
          l.pos.y += sqrt(difficulty) * 9;
          color("transparent");
          if (rect(l.pos.x, 10, 10, l.pos.y).isColliding.rect.blue) {
            l.isHit = true;
            for (let i = 0; i < 99; i++) {
              l.pos.y--;
              if (!rect(l.pos.x, 10, 10, l.pos.y).isColliding.rect.blue) {
                break;
              }
            }
          }
        }
        color("red");
        rect(l.pos.x, 10, 10, l.pos.y);
      });
      if (input.isJustPressed) {
        play("select");
        player.vx *= -1;
      }
      player.pos.y += scr;
      if (!input.isPressed) {
        player.pos.x += player.vx * sqrt(difficulty);
        if (
          (player.pos.x < 0 && player.vx < 0) ||
          (player.pos.x > 99 && player.vx > 0)
        ) {
          player.vx *= -1;
        }
        player.pos.x = clamp(player.pos.x, 0, 99);
        player.pos.y -= sqrt(difficulty) * 0.5;
        player.dist += sqrt(difficulty) * 0.5;
        player.ticks += sqrt(difficulty);
      }
      if (player.pos.y > 99) {
        play("lucky");
        end();
      }
      color("black");
      if (
        char(addWithCharCode("a", floor(player.ticks / 20) % 2), player.pos, {
          mirror: { x: player.vx },
        }).isColliding.rect.red
      ) {
        particle(player.pos, 30, 3);
        scrY += 7;
        player.pos.y += 7;
        play("explosion");
        resetLaser();
      }

      function resetLaser() {
        lasers = [];
        laserCount = 0;
        lcv *= rnd();
        lcVv *= rnd();
        player.dist = 0;
      }
    }
    window.update = update;
  },
  dmissile() {
    title = "D MISSILE";

    description = `
    [Tap]  Launch
    [Hold] Turn
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 9,
    };

    /**
     * @type {{
     * pos: Vector, vel: Vector, from: Vector, ticks: number, id: number,
     * isRemoving: boolean
     * }[]}
     */
    let enemies;
    let nextEnemyTicks;
    let enemyId;
    /** @type {{pos: Vector, angle: number, speed: number}[]} */
    let players;
    let tapTicks;
    let multiplier;
    const initAngle = (-PI / 9) * 8;
    const initPos = vec(60, 90);

    function update() {
      if (!ticks) {
        enemies = [];
        nextEnemyTicks = 0;
        enemyId = 0;
        players = [];
        tapTicks = 0;
        multiplier = 1;
      }
      if (input.isJustPressed) {
        play("select");
        tapTicks = players.length === 0 ? 99 : players.length >= 3 ? 0 : 9;
      }
      tapTicks--;
      if (input.isJustReleased && tapTicks > 0) {
        play("coin");
        players.push({
          pos: vec(initPos),
          angle: initAngle,
          speed: 0.5 * sqrt(difficulty),
        });
        multiplier *= 0.9;
        if (multiplier < 1) {
          multiplier = 1;
        }
      }
      remove(players, (p) => {
        p.pos.addWithAngle(p.angle, p.speed);
        p.speed *= 1.002;
        if (input.isPressed) {
          p.angle += p.speed * (p.speed < 3 * sqrt(difficulty) ? 0.1 : 0.01);
        }
        color("purple");
        box(vec(p.pos).addWithAngle(p.angle, -3), 5);
        color("blue");
        bar(p.pos, 3, 3, p.angle);
        return !p.pos.isInRect(-3, -3, 106, 93);
      });
      if (players.length < 3) {
        color("blue");
        bar(initPos, 3, 3, initAngle);
      }
      color("light_black");
      rect(0, 90, 100, 10);
      if (enemies.length === 0) {
        nextEnemyTicks = 0;
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        const c = rndi(3, 6);
        times(c, () => {
          const pos = vec(rnd(10, 90), -rnd(5, 25));
          const vel = vec(rnd(1, sqrt(difficulty)) * 0.1).rotate(
            pos.angleTo(rnd(10, 90), 90)
          );
          const ticks =
            rnd() < sqrt(difficulty) ? ceil(rnd(300, 400) / sqrt(difficulty)) : 999;
          enemies.push({
            pos,
            vel,
            from: vec(pos),
            ticks,
            id: enemyId,
            isRemoving: false,
          });
          enemyId++;
        });
        nextEnemyTicks = (150 / sqrt(difficulty)) * c;
      }
      remove(enemies, (e) => {
        if (e.isRemoving) {
          return true;
        }
        if (e.ticks > 0) {
          e.pos.add(e.vel);
          e.ticks--;
          if (e.ticks === 0) {
            play("hit");
            const c = rndi(2, 5);
            times(c, (i) => {
              const pos = vec(e.pos);
              const vel = vec(e.vel.length).rotate(pos.angleTo(rnd(10, 90), 90));
              enemies.push({
                pos,
                vel,
                from: vec(pos),
                ticks: 999,
                id: i === 0 ? e.id : enemyId,
                isRemoving: false,
              });
              enemyId++;
            });
          }
        }
        color("light_black");
        line(e.from, e.pos, 2);
        if (e.ticks > 0) {
          color("red");
          if (box(e.pos, 4).isColliding.rect.blue) {
            play("powerUp");
            addScore(floor(multiplier), e.pos);
            particle(e.pos);
            multiplier += 1 / clamp(players.length, 1, 99);
            enemies.forEach((ae) => {
              if (ae.id === e.id) {
                ae.isRemoving = true;
              }
            });
            return true;
          }
        }
        if (e.pos.y > 90) {
          play("explosion");
          end();
        }
      });
      color("black");
      text(`x${floor(multiplier)}`, 3, 9);
    }
    window.update = update;
  },
  dpistols() {
    title = "D PISTOLS";

    description = `
    [Tap]
     Turn & Fire
    [Hold]
     Cross Fire
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
      lll
    ll l l
     llll
     l  l
    ll  ll
    `,
      `
      lll
    ll l l
     llll
      ll
     l  l
     l  l
    `,
    ];

    options = {
      theme: "crt",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 7,
    };

    /** @type {{pos: Vector, my: -1 | 1}} */
    let player;
    let holdTicks;
    /** @type {{pos: Vector, angle: number}[]} */
    let shots;
    /** @type {{pos: Vector, vel: Vector, ticks: number}[]} */
    let enemies;
    let nextEnemyTicks;
    let nextEnemyY;
    let prevEnemyVx;
    let multiplier;

    function update() {
      if (!ticks) {
        player = { pos: vec(50, 20), my: 1 };
        holdTicks = 0;
        shots = [];
        enemies = [];
        nextEnemyTicks = 0;
        nextEnemyY = 50;
        prevEnemyVx = 1;
        multiplier = 0;
      }
      if (input.isJustPressed) {
        play("laser");
        player.my *= -1;
        times(2, (i) => {
          shots.push({
            pos: vec(player.pos.x, player.pos.y + player.my),
            angle: i * PI,
          });
        });
        multiplier = clamp(multiplier - 1, 0, 99);
      }
      if (input.isPressed) {
        holdTicks += difficulty;
        if (holdTicks > 30) {
          play("select");
          times(4, (i) => {
            shots.push({ pos: vec(player.pos), angle: (i * PI) / 2 });
          });
          holdTicks = 0;
          multiplier = clamp(multiplier - 5, 1, 99);
        }
      } else {
        holdTicks = 0;
      }
      player.pos.y += player.my * difficulty * (1 - holdTicks / 30);
      if (
        (player.pos.y < 0 && player.my < 0) ||
        (player.pos.y > 99 && player.my > 0)
      ) {
        player.my *= -1;
      }
      color("black");
      char(addWithCharCode("a", floor(ticks / 15) % 2), player.pos, {
        mirror: { x: player.my },
      });
      remove(shots, (s) => {
        s.pos.addWithAngle(s.angle, difficulty * 2);
        bar(s.pos, 1, 6, s.angle);
        return !s.pos.isInRect(-3, -3, 106, 106);
      });
      if (enemies.length === 0) {
        nextEnemyTicks = 0;
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        if (rnd() < 0.3) {
          nextEnemyY = rnd(9, 90);
          prevEnemyVx *= -1;
        }
        const vel = vec(prevEnemyVx, 0);
        vel.x *= rnd(1, difficulty) * 0.3;
        enemies.push({ pos: vec(vel.x > 0 ? -3 : 103, nextEnemyY), vel, ticks: 0 });
        nextEnemyTicks = rnd(20, 40) / difficulty;
      }
      color("red");
      remove(enemies, (e) => {
        e.pos.add(e.vel);
        if ((e.pos.x > 50 && e.vel.x > 0.1) || (e.pos.x < 50 && e.vel.x < -0.1)) {
          e.pos.x = 50;
          e.vel.y = player.pos.y < e.pos.y ? -abs(e.vel.x) : abs(e.vel.x);
          e.vel.x *= 0.0001;
        }
        e.ticks++;
        const c = char(addWithCharCode("c", floor(e.ticks / 15) % 2), e.pos, {
          mirror: { x: e.vel.x < 0 ? -1 : 1 },
        }).isColliding;
        if (c.rect.black) {
          play("hit");
          multiplier = clamp(multiplier + 1, 0, 99);
          addScore(multiplier, e.pos);
          particle(e.pos);
          return true;
        }
        if (c.char.a || c.char.b) {
          play("explosion");
          end();
        }
      });
    }
    window.update = update;
  },
  embattled() {
    title = "EMBATTLED";

    description = `
    [Tap]  Turn
    [Hold] Defense
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
    ];

    options = {
      theme: "pixel",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 5,
    };

    /**
     * @type {{
     * pos: Vector, angle: number, speed: number, turretAngle: number,
     * targetPos: Vector,
     * fireTicks: number, fireInterval: number, side: number
     * }[]}
     */
    let tanks;
    let nextTankTicks;
    let currentSide;
    let sideChangeCount;
    /** @type {{pos: Vector, vel: Vector, side: number}[]} */
    let bullets;
    /** @type {{pos: Vector, vy: number, pressedTicks: number}} */
    let player;
    let multiplier;
    const tankAngleVel = 0.02;
    const tankTurretAngleVel = 0.03;

    function update() {
      if (!ticks) {
        tanks = [];
        nextTankTicks = 0;
        currentSide = 0;
        sideChangeCount = 0;
        bullets = [];
        player = { pos: vec(50, 30), vy: 1, pressedTicks: 0 };
        multiplier = 1;
      }
      if (
        input.isJustPressed ||
        (player.pos.y < 3 && player.vy < 0) ||
        (player.pos.y > 97 && player.vy > 0)
      ) {
        play("select");
        player.vy *= -1;
      }
      const pWall = player.pressedTicks > 10 / sqrt(difficulty);
      if (input.isPressed) {
        player.pressedTicks++;
      } else {
        player.pos.y += player.vy * difficulty * 0.5;
        player.pressedTicks = 0;
      }
      const playerHasWall = player.pressedTicks > 10 / sqrt(difficulty);
      if (!pWall && playerHasWall) {
        play("powerUp");
      }
      color(playerHasWall ? "cyan" : "blue");
      //@ts-ignore
      char(addWithCharCode("a", floor(ticks / 20) % 2), player.pos, {
        mirror: { x: player.vy },
      });
      let hwr = 1;
      if (playerHasWall) {
        box(player.pos.x - 5, player.pos.y, 5, 15);
        box(player.pos.x + 6, player.pos.y, 5, 15);
        hwr *= 2;
      }
      remove(bullets, (b) => {
        b.pos.add(vec(b.vel).mul(hwr));
        color(b.side === 0 ? "red" : "purple");
        const c = bar(b.pos, 3, 3, b.vel.angle).isColliding;
        if (c.rect.cyan) {
          play("hit");
          return true;
        }
        if (c.char.a || c.char.b) {
          play("lucky");
          end();
        }
      });
      if (tanks.length === 0) {
        nextTankTicks = 0;
      }
      nextTankTicks -= hwr;
      if (nextTankTicks < 0) {
        const side = currentSide;
        sideChangeCount--;
        if (sideChangeCount <= 0) {
          currentSide = currentSide === 0 ? 1 : 0;
          sideChangeCount = rndi(1, 4);
        }
        const pos = vec(side === 0 ? -5 : 105, rnd(99));
        const angle = pos.angleTo(player.pos);
        const fireInterval = rnd(300, 400) / difficulty;
        tanks.push({
          pos,
          angle,
          speed: rnd(1, difficulty) * 0.02,
          turretAngle: angle,
          targetPos: undefined,
          fireTicks: rnd(fireInterval),
          fireInterval,
          side,
        });
        nextTankTicks = rnd(60, 80) / difficulty;
      }
      remove(tanks, (t) => {
        let md;
        if (playerHasWall) {
          md = t.pos.distanceTo(player.pos);
          t.targetPos = player.pos;
        } else {
          md = 99;
          t.targetPos = undefined;
        }
        tanks.forEach((ot) => {
          if (t.side === ot.side) {
            return;
          }
          const d = t.pos.distanceTo(ot.pos);
          if (d < md) {
            md = d;
            t.targetPos = ot.pos;
          }
        });
        if (t.targetPos != null) {
          const ta = t.pos.angleTo(t.targetPos);
          let oa = wrap(ta - t.turretAngle, -PI, PI);
          let tv = tankTurretAngleVel * difficulty * hwr;
          if (abs(oa) < tv) {
            t.turretAngle = ta;
          } else {
            t.turretAngle += oa > 0 ? tv : -tv;
          }
          oa = wrap(ta - t.angle, -PI, PI);
          tv = tankAngleVel * difficulty;
          if (abs(oa) < tv) {
            t.angle = ta;
          } else {
            t.angle += oa > 0 ? tv : -tv;
          }
        }
        t.pos.addWithAngle(t.angle, t.speed * hwr);
        t.fireTicks -= hwr;
        if (t.fireTicks < 0) {
          play("laser");
          bullets.push({
            pos: vec(t.pos),
            vel: vec().addWithAngle(t.turretAngle, difficulty * 0.5),
            side: t.side,
          });
          t.fireTicks = t.fireInterval;
        }
        color(t.side === 0 ? "light_red" : "light_purple");
        const c = bar(t.pos, 1, 6, t.angle).isColliding;
        if (c.rect[t.side === 0 ? "purple" : "red"]) {
          play("explosion");
          color("black");
          particle(t.pos);
          addScore(multiplier, t.pos);
          multiplier++;
          return true;
        }
        if (c.char.a || c.char.b) {
          play("lucky");
          end();
        }
        color("black");
        bar(t.pos, 3, 3, t.turretAngle, 0);
        return !t.pos.isInRect(-5, -5, 110, 110);
      });
      color("transparent");
      remove(bullets, (b) => {
        const c = bar(b.pos, 3, 3, b.vel.angle).isColliding.rect;
        if (c[b.side === 0 ? "light_purple" : "light_red"]) {
          return true;
        }
      });
      if (ticks % 60 === 0 && multiplier > 1) {
        multiplier--;
      }
      color("black");
      text(`+${multiplier}`, 3, 9);
    }
    window.update = update;
  },
  grenadier() {
    title = "GRENADIER";

    description = `
    [Tap]  Climb out
    [Hold] Throw
    `;

    characters = [
      `
      ll
      l
     llll
     ll
      llll
    ll   l
    `,
      `
    ll
    l  ll
     ll
    ll
      llll
    ll
    `,
      `
      ll
      l
     lllll
    l l
      llll
    ll
    `,
      `
       ll
    ll l
      lll
       l l
    llll
        l
    `,
      `
      ll
    llll
      lll
     llll
    l l ll
     llll
    `,
      `
     llll
    llll
     llll
    `,
    ];

    options = {
      viewSize: { x: 200, y: 80 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 5,
    };

    /** @type { {x: number}[] } */
    let holes;
    /** @type { {x: number, vx: number, fireTicks: number, fireInterval: number, fireSpeed: number}[] } */
    let tanks;
    let tankAddTicks;
    /** @type { {x: number, vx: number}[] } */
    let bullets;
    let px;
    /** @type { "in_hole" | "throwing" | "running"} */
    let pState;
    let pAngle;
    /** @type { {pos: Vector, vel: Vector}[] } */
    let grenades;
    let speedRatio;

    function update() {
      if (!ticks) {
        holes = [{ x: 10 }];
        tanks = [];
        bullets = [];
        grenades = [];
        px = 10;
        pState = "in_hole";
        tankAddTicks = 0;
        speedRatio = 1;
      }
      const scr = (px - 10) * 0.05;
      color("black");
      rect(0, 70, 200, 9);
      color("white");
      holes = holes.filter((h) => {
        h.x -= scr;
        if (box(h.x, 70, 6, 10).isColliding.char.e) {
          return false;
        }
        return h.x > -4;
      });
      color("red");
      tanks.forEach((t) => {
        char("e", t.x, 67);
      });
      color("black");
      grenades = grenades.filter((g) => {
        g.pos.add(g.vel);
        g.vel.y += 0.1 * difficulty;
        if (text("o", g.pos).isColliding.char.e) {
          return false;
        }
        if (g.pos.y > 68) {
          play("hit");
          particle(g.pos, 10, 1, -PI / 2, PI * 0.7);
          holes.push({ x: g.pos.x });
          return false;
        }
        return true;
      });
      tankAddTicks--;
      if (tankAddTicks < 0) {
        const sd = rnd(sqrt(difficulty) - 1) + 1;
        const fi = 300 / (rnd(sqrt(difficulty)) + 1);
        const fs = rnd(sqrt(sqrt(difficulty)) - 1) + 1;
        tanks.push({
          x: 203,
          vx: 0.08 * sd,
          fireTicks: rnd(fi),
          fireInterval: fi,
          fireSpeed: 0.4 * fs,
        });
        tankAddTicks = 200 / (rnd(sqrt(difficulty)) + 1);
      }
      tanks = tanks.filter((t) => {
        t.x -= t.vx * speedRatio + scr;
        color("transparent");
        if (box(t.x, 67, 6, 6).isColliding.text.o) {
          play("explosion");
          color("red");
          particle(t.x, 67, 20, 2, -PI / 2, PI * 1.2);
          addScore(t.x, t.x, 67);
          return false;
        }
        t.fireTicks--;
        if (t.x > 150 && pState !== "in_hole" && t.fireTicks < 0) {
          play("laser");
          t.fireTicks = t.fireInterval;
          bullets.push({ x: t.x - 5, vx: t.fireSpeed });
        }
        return t.x > -4;
      });
      color("red");
      bullets = bullets.filter((b) => {
        b.x -= b.vx * speedRatio + scr;
        char("f", b.x, 65);
        return b.x > -4;
      });
      if (tanks.length === 0) {
        tankAddTicks *= 0.7;
      }
      color("transparent");
      holes = holes.filter((h) => {
        return !box(h.x, 70, 7, 10).isColliding.char.e;
      });
      color("black");
      px -= scr;
      if (pState === "in_hole") {
        speedRatio += 0.05;
        if (input.isJustPressed) {
          pState = "running";
          px += 6;
        } else {
          if (char("a", px, 72).isColliding.char.e) {
            play("lucky");
            end();
          }
          color("transparent");
          if (box(px + 5, 72, 6, 6).isColliding.rect.white) {
            px++;
          }
        }
      } else if (pState === "running") {
        speedRatio += (1 - speedRatio) * 0.1;
        px += 0.8 * sqrt(difficulty);
        const c = char(addWithCharCode("c", floor(ticks / 30) % 2), px, 67)
          .isColliding;
        if (c.char.e || c.char.f) {
          play("lucky");
          end();
        }
        if (c.rect.white) {
          pState = "in_hole";
        } else if (input.isJustPressed) {
          pState = "throwing";
          pAngle = 0;
        }
      } else if (pState === "throwing") {
        speedRatio += (1 - speedRatio) * 0.1;
        const p = vec(px, 67);
        if (input.isJustReleased || pAngle < -1) {
          play("powerUp");
          grenades.push({
            pos: vec(p),
            vel: vec((4 - pAngle * 0.5) * sqrt(difficulty), 0).rotate(pAngle),
          });
          pState = "running";
        } else {
          const c = char("b", p).isColliding.char;
          if (c.e || c.f) {
            play("lucky");
            end();
          }
          line(p, vec(p).add(vec(10, 0).rotate(pAngle)), 2);
          pAngle -= 0.02 * sqrt(difficulty);
        }
      }
    }
    window.update = update;
  },
  hyperlaser() {
    title = "HYPER LASER";

    description = `
    [Hold] Laser
    `;

    characters = [
      `
    LllllL
    lLLLLl
    lLLLLl
    lLLLLl
    lLLLLl
    LllllL
    `,
      `
      l
      l
    ll ll
      l
      l
    `,
      `
     yy
    ylly
    ylly
     yy
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 20,
    };

    /** @type {{pos: Vector, vel: Vector, ticks: number}[]} */
    let lasers;
    /** @type {Vector[]} */
    let blocks;
    let nextBlockDist;
    /** @type {{pos: Vector, angle: number, laserTicks: number, hasShield: boolean}} */
    let player;
    /**
     * @type {{
     * pos: Vector, angle: number, targetAngle: number, turretAngle: number,
     * shotAngle: number, burstTicks: number, burstIndex: number, burstCount: number
     * shotTicks: number, shotInterval: number
     * turnTicks: number
     * }[]}
     */
    let enemies;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let shots;
    let nextEnemyDist;
    let multiplier;

    function update() {
      if (!ticks) {
        lasers = [];
        blocks = [];
        nextBlockDist = 0;
        player = {
          pos: vec(50, 95),
          angle: -PI / 2,
          laserTicks: 0,
          hasShield: false,
        };
        enemies = [];
        shots = [];
        nextEnemyDist = 0;
        multiplier = 1;
      }
      color("light_cyan");
      rect(0, 0, 5, 100);
      rect(95, 0, 5, 100);
      let scr = difficulty * 0.1;
      nextBlockDist -= scr;
      if (nextBlockDist < 0) {
        blocks.push(vec(rnd(8, 92), -9));
        nextBlockDist = rnd(16);
      }
      color("red");
      const sp = input.pos.clamp(1, 99, 1, 99);
      char("b", sp);
      const ta = player.pos.angleTo(sp);
      if (input.isPressed) {
        player.hasShield = false;
        player.laserTicks--;
        if (player.laserTicks < 0) {
          play("laser");
          lasers.push({
            pos: vec(player.pos),
            vel: vec().addWithAngle(ta, sqrt(difficulty) * 3),
            ticks: 0,
          });
          player.laserTicks = 9 / sqrt(difficulty);
        }
      } else {
        player.hasShield = true;
        const x = clamp(input.pos.x, 7, 93);
        const s = sqrt(difficulty) * 0.3;
        if (player.pos.x < x - 1) {
          player.pos.x += s;
          player.angle += wrap(-player.angle, -PI, PI) * 0.1;
        }
        if (player.pos.x > x + 1) {
          player.pos.x -= s;
          player.angle += wrap(PI - player.angle, -PI, PI) * 0.1;
        }
        color("light_blue");
        arc(player.pos, 5, 2, ticks * 0.03, ticks * 0.1 + PI);
        arc(player.pos, 5, 2, ticks * 0.03 + PI, ticks * 0.1 + PI * 2);
      }
      color("black");
      bar(player.pos, 1, 3, player.angle);
      const p = vec(player.pos);
      color("light_black");
      p.addWithAngle(player.angle + PI / 2, 2);
      bar(p, 4, 2, player.angle);
      p.addWithAngle(player.angle + PI / 2, -4);
      bar(p, 4, 2, player.angle);
      color("red");
      bar(player.pos, 2, 2, ta, -0.5);
      color("black");
      remove(blocks, (b) => {
        b.y += scr;
        const c = char("a", b).isColliding;
        if (c.rect.black) {
          particle(b);
          return true;
        }
        return (c.char.a && b.y < -3) || b.y > 103;
      });
      remove(lasers, (l) => {
        l.pos.y += scr;
        const pp = vec(l.pos);
        color("transparent");
        l.pos.add(l.vel);
        let isColliding = false;
        if (
          bar(l.pos.x, pp.y, 5, 2, l.vel.angle).isColliding.char.a ||
          (l.pos.x < 5 && l.vel.x < 0) ||
          (l.pos.x > 95 && l.vel.x > 0)
        ) {
          l.vel.x *= -1;
          isColliding = true;
        }
        if (bar(pp.x, l.pos.y, 5, 2, l.vel.angle).isColliding.char.a) {
          l.vel.y *= -1;
          isColliding = true;
        }
        if (
          !isColliding &&
          bar(l.pos.x, l.pos.y, 5, 2, l.vel.angle).isColliding.char.a
        ) {
          l.vel.x *= -1;
          l.vel.y *= -1;
          isColliding = true;
        }
        if (isColliding) {
          l.pos.set(pp);
          l.pos.add(l.vel);
        }
        // @ts-ignore
        color(["blue", "purple", "cyan", "green"][l.ticks % 4]);
        l.ticks++;
        const c = bar(l.pos, 5, 2, l.vel.angle).isColliding;
        if (c.char.a) {
          return true;
        }
        return l.pos.y < -5 || l.pos.y > 105 || l.ticks > 120 / sqrt(difficulty);
      });
      if (enemies.length === 0) {
        nextBlockDist = 0;
      }
      nextEnemyDist--;
      if (nextEnemyDist < 0) {
        const shotInterval = rnd(60, 120) / sqrt(difficulty);
        enemies.push({
          pos: vec(rnd(10, 90), -9),
          angle: PI / 2,
          targetAngle: PI / 2,
          shotAngle: PI / 2,
          turretAngle: PI / 2,
          burstTicks: 9999,
          burstIndex: 0,
          burstCount: rndi(3, 9),
          shotTicks: rnd(shotInterval),
          shotInterval,
          turnTicks: 0,
        });
        nextEnemyDist = rnd(150, 200) / sqrt(difficulty);
      }
      remove(enemies, (e) => {
        e.pos.y += scr;
        const pp = vec(e.pos);
        let isMoving = false;
        if (abs(wrap(e.angle - e.targetAngle, -PI, PI)) < 0.1) {
          e.angle = e.targetAngle;
          e.pos.addWithAngle(e.angle, sqrt(difficulty) * 0.1);
          isMoving = true;
          e.turnTicks--;
        } else {
          e.angle += wrap(e.targetAngle - e.angle, -PI, PI) * 0.1;
        }
        color("yellow");
        const c = bar(e.pos, 2, 3, e.angle).isColliding;
        const p = vec(e.pos);
        color("light_black");
        p.addWithAngle(e.angle + PI / 2, 2);
        bar(p, 4, 1, e.angle);
        p.addWithAngle(e.angle + PI / 2, -4);
        bar(p, 4, 1, e.angle);
        e.shotTicks--;
        let hasShield = e.shotTicks > 0 && e.pos.y < 70;
        if (hasShield) {
          e.turretAngle = (round(e.pos.angleTo(player.pos) / (PI / 4)) * PI) / 4;
        }
        color("red");
        bar(e.pos, 2, 2, e.turretAngle, -0.5);
        if (e.shotTicks < 0 && e.burstIndex <= 0) {
          e.burstTicks = 0;
          e.burstIndex = e.burstCount;
        }
        e.burstTicks--;
        if (e.burstTicks < 0) {
          shots.push({
            pos: vec(e.pos),
            vel: vec().addWithAngle(e.turretAngle, sqrt(difficulty) * 2),
          });
          e.burstIndex--;
          if (e.burstIndex > 0) {
            e.burstTicks = 20 / sqrt(difficulty);
          } else {
            e.burstTicks = 9999;
            e.shotTicks = e.shotInterval;
          }
        }
        if (
          isMoving &&
          (c.char.a || e.turnTicks < 0 || e.pos.x < 9 || e.pos.x > 90)
        ) {
          e.pos.set(pp);
          e.targetAngle = wrap(
            e.targetAngle + ((rndi(2) * 2 - 1) * PI) / 2,
            -PI,
            PI
          );
          e.turnTicks = rnd(200, 300) / sqrt(difficulty);
        }
        color("light_yellow");
        if (hasShield) {
          arc(e.pos, 4, 2, ticks * 0.03, ticks * 0.1 + PI);
          arc(e.pos, 4, 2, ticks * 0.03 + PI, ticks * 0.1 + PI * 2);
        } else if (c.rect.blue || c.rect.purple || c.rect.cyan || c.rect.green) {
          play("explosion");
          addScore(multiplier * 10, e.pos);
          color("red");
          particle(e.pos, 19, 2);
          return true;
        }
        if (e.pos.y > 99) {
          color("red");
          text("X", e.pos.x, 96);
          play("lucky");
          end();
        }
      });
      color("transparent");
      remove(blocks, (b) => {
        return char("a", b).isColliding.rect.yellow && b.y < -3;
      });
      remove(lasers, (l) => {
        if (bar(l.pos, 5, 2, l.vel.angle).isColliding.rect.light_yellow) {
          play("hit");
          return true;
        }
      });
      color("black");
      remove(shots, (s) => {
        s.pos.y += scr;
        s.pos.add(s.vel);
        const c = char("c", s.pos).isColliding;
        if (!player.hasShield && c.rect.black) {
          play("lucky");
          end();
        }
        if (player.hasShield && c.rect.light_blue) {
          play("powerUp");
          addScore(multiplier, player.pos);
          multiplier++;
          return true;
        }
        return !s.pos.isInRect(5, 0, 90, 100) || c.char.a;
      });
    }
    window.update = update;
  },
  islash() {
    title = "I SLASH";

    description = `
    [Hold] Slash
    `;

    characters = [
      `
      ll
     ll
    llll
     l  l
    l l
    `,
      `
       ll
     ll
      l
     l ll
    l
    `,
      `
       ll
     ll
      l
     l l
      l l
    `,
    ];

    options = {
      viewSize: { x: 200, y: 50 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 7,
    };

    /** @type {{x: number, ticks: number, isRemoved: boolean}[]} */
    let enemies;
    let nextEnemyDist;
    /**
     * @type {{
     * x: number, vx: number, slashDist: number, ticks: number, hitX: number,
     * state: "wait" | "slash"
     * }}
     */
    let player;
    let isSlashReady;
    let floorX;
    let multiplier;
    const playerY = 37;

    function update() {
      if (!ticks) {
        enemies = [];
        nextEnemyDist = 0;
        player = {
          x: 10,
          vx: 0,
          slashDist: 0,
          ticks: 0,
          hitX: 0,
          state: "wait",
        };
        isSlashReady = false;
        floorX = 100;
        multiplier = 1;
      }
      const scr = (player.x - 30) * 0.05;
      color("light_black");
      rect(0, 40, 200, 10);
      floorX = wrap(floorX - scr, 0, 200);
      color("white");
      rect(floorX, 40, 1, 10);
      nextEnemyDist -= scr + (player.state === "wait" ? sqrt(difficulty) : 0);
      if (enemies.length === 0) {
        nextEnemyDist = 0;
      }
      if (nextEnemyDist <= 0) {
        const d = rnd(15, 30);
        const c = rndi(3, 10);
        let x = 203;
        times(c, (i) => {
          enemies.push({ x, ticks: 0, isRemoved: false });
          x += d;
        });
        nextEnemyDist = d * c + rnd(30);
      }
      if (input.isJustReleased) {
        isSlashReady = true;
      }
      const isSlashing = isSlashReady && input.isPressed;
      player.x -= scr + player.vx;
      if (player.x < 0) {
        play("lucky");
        end();
      }
      player.vx *= 0.9;
      if (isSlashing && player.vx < 1 && player.state === "wait") {
        player.slashDist = (enemies[0].x - player.x) * 2;
        startSlash();
      }
      if (player.state === "wait") {
        if (enemies[0].x < player.x) {
          hitEnemy(0);
        }
      } else {
        color("red");
        rect(player.x, playerY, -player.slashDist, 1);
        player.ticks--;
        if (player.ticks < 0) {
          if (isSlashing) {
            startSlash();
          } else {
            player.state = "wait";
          }
        }
      }
      color("black");
      if (player.vx > 1) {
        player.hitX -= scr;
        rect(player.x, playerY, player.hitX - player.x, 1);
      }
      char("a", player.x, playerY);
      remove(enemies, (e) => {
        if (e.isRemoved) {
          return true;
        }
        e.x -= scr;
        if (player.state === "wait") {
          e.x -= sqrt(difficulty);
          e.ticks += sqrt(difficulty);
        }
        char(addWithCharCode("b", floor(e.ticks / 15) % 2), e.x, playerY);
      });
      text(`x${multiplier}`, 3, 9);

      function startSlash() {
        player.x += player.slashDist;
        let isHitting = false;
        if (enemies.length > 1 && enemies[1].x < player.x) {
          hitEnemy(1);
          isHitting = true;
        } else {
          player.state = "slash";
          player.ticks = 9 / sqrt(difficulty);
        }
        if (enemies[0].x < player.x) {
          color("red");
          particle(enemies[0].x, playerY);
          enemies[0].isRemoved = true;
          if (!isHitting) {
            play("explosion");
            addScore(multiplier, enemies[0].x, playerY);
            multiplier++;
          }
        } else {
          player.state = "wait";
        }
      }

      function hitEnemy(ei) {
        play("select");
        player.vx = (player.x - enemies[ei].x + 9) * 0.25;
        player.x = enemies[ei].x - 6;
        player.hitX = enemies[ei].x;
        color("black");
        particle(player.hitX, playerY, 9, player.vx, PI, 0.1);
        player.state = "wait";
        if (multiplier > 1) {
          multiplier--;
        }
      }
    }
    window.update = update;
  },
  laserfortress() {
    title = "LASER FORTRESS";

    description = `
    [Hold] Laser irradiation
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
      lll
    ll l l
     llll
     l  l
    ll  ll
    `,
      `
      lll
    ll l l
     llll
      ll
     l  l
     l  l
    `,
      `
      l
      l
    ll ll
      l
      l
    `,
      `
     l
    l  l
    lllll
    l  l
     l
    `,
    ];

    options = {
      theme: "pixel",
      viewSize: { x: 160, y: 60 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 1,
    };

    /** @type {{x: number, vx: number, ticks: number, type: "ally" | "enemy"}[]} */
    let objs;
    let nextObjTicks;
    let nextObjCount;
    /** @type {"ally" | "enemy"} */
    let nextObjType;
    let highSpeedIndex;
    let sightX;
    let laserX;
    let multiplier;

    function update() {
      if (!ticks) {
        objs = [];
        nextObjTicks = 0;
        nextObjCount = 5;
        highSpeedIndex = -1;
        nextObjType = "enemy";
        sightX = 40;
        laserX = undefined;
        multiplier = 1;
      }
      color("blue");
      rect(0, 50, 200, 10);
      color("light_cyan");
      rect(0, 7, 14, 22);
      char("f", 17, 8);
      if (input.isJustPressed) {
        play("select");
        laserX = sightX;
        multiplier = 1;
        color("blue");
        particle(20, 8, 9, 3, 0, PI / 8);
      }
      if (laserX != null && input.isPressed) {
        play("laser");
        color("blue");
        line(laserX, 50, 20, 8, 2);
        laserX += difficulty * 2;
        particle(laserX, 50, 1, 2, -PI / 2, PI / 6);
        color("purple");
        box(laserX - 2, 50, 5, 1);
      }
      nextObjTicks--;
      if (nextObjTicks < 0) {
        objs.push({
          x: 163,
          vx: difficulty * (nextObjCount === highSpeedIndex ? 2 : 1),
          ticks: rndi(99),
          type: nextObjType,
        });
        nextObjCount--;
        if (nextObjCount < 0) {
          nextObjCount = 9 - floor(sqrt(rnd(50)));
          nextObjTicks = rnd(20, 30) / difficulty;
          if (nextObjType === "ally") {
            nextObjType = "enemy";
          } else if (rnd() < 0.3) {
            nextObjType = "ally";
          }
          highSpeedIndex = rnd() < 0.5 ? -1 : rndi(2);
        } else {
          nextObjTicks = rnd(5, 8) / difficulty;
        }
      }
      let minX = 200;
      remove(objs, (o) => {
        o.x -= o.vx;
        if (o.type === "enemy" && o.x < minX) {
          minX = o.x;
        }
        o.ticks++;
        color(o.type === "ally" ? "blue" : "red");
        if (
          char(
            addWithCharCode(o.type === "ally" ? "a" : "c", floor(o.ticks / 12) % 2),
            o.x,
            47,
            { mirror: { x: -1 } }
          ).isColliding.rect.purple
        ) {
          if (o.type === "ally") {
            play("explosion");
            end();
          } else {
            play("hit");
            particle(o.x, 47);
            addScore(multiplier, o.x, 47);
            multiplier++;
          }
          return true;
        }
        if (o.x < 0) {
          if (o.type === "enemy") {
            play("explosion");
            color("red");
            text("X", 3, 47);
            end();
          }
          return true;
        }
      });
      if (minX < 200) {
        sightX += (minX - difficulty * 3 - 5 - sightX) * 0.3;
      }
      color("black");
      char("e", sightX, 47);
    }
    window.update = update;
  },
  mortar() {
    title = "MORTAR";

    description = `
    [Hold]
     Adjust distance
    [Release]
     Fire
    `;

    characters = [
      `
      ll
      ll
      ll
    l ll l
    llllll
    ll  ll
    `,
      `
    llllll
     l  l
     l  l
    llllll
      ll
      ll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 3,
    };

    /** @type {{pos: Vector, vy: number}[]} */
    let enemies;
    let nextEnemyTicks;
    let maxEnemyY;
    /** @type {{pos: Vector, vx: number, sightY: number}} */
    let mortar;
    /** @type {{pos: Vector, width: number}} */
    let shot;
    /** @type {{pos: Vector, targetRadius: number, radius: number}} */
    let explosion;
    let oy;
    let endCount;
    let multiplier;
    let sightSpeedRatio;
    /** @type {Vector[]} */
    let grounds;

    function update() {
      if (!ticks) {
        enemies = times(5, () => {
          return { pos: vec(rnd(49, 60), rnd(-149, -140)), vy: 0.1 };
        });
        nextEnemyTicks = 0;
        maxEnemyY = 0;
        mortar = { pos: vec(30, 95), vx: 1, sightY: undefined };
        shot = { pos: vec(), width: undefined };
        explosion = { pos: vec(), targetRadius: undefined, radius: undefined };
        oy = 0;
        endCount = 0;
        multiplier = 1;
        sightSpeedRatio = 3;
        grounds = times(99, () => vec(rnd(99), rnd(-300, 100)));
      }
      color("light_black");
      grounds.forEach((g) => {
        box(g.x, g.y + oy, 3, 1);
      });
      if (explosion.radius != null) {
        color("red");
        explosion.radius += (explosion.targetRadius - explosion.radius) * 0.1;
        arc(explosion.pos.x, explosion.pos.y + oy, explosion.radius, 5);
        if (explosion.targetRadius - explosion.radius < 1) {
          explosion.radius = undefined;
        }
      } else if (mortar.sightY != null) {
        mortar.sightY -= sqrt(difficulty) * 2 * sightSpeedRatio;
        let radius = 0;
        if (mortar.sightY < 0) {
          oy +=
            (90 - mortar.sightY - oy) * (0.05 * sqrt(difficulty) * sightSpeedRatio);
          radius = clamp(-mortar.sightY * 0.3, 0, 30);
        }
        radius += 2;
        color("black");
        arc(mortar.pos.x, mortar.sightY + oy, radius, 2);
        if (input.isJustReleased || mortar.sightY < -200) {
          if (radius === 2) {
            if (shot.width == null) {
              play("laser");
              shot.pos.set(mortar.pos);
              shot.width = ceil((91 - mortar.sightY) * 0.2);
            }
          } else {
            play("explosion");
            explosion.targetRadius = radius;
            explosion.radius = 0;
            explosion.pos.set(mortar.pos.x, mortar.sightY);
          }
          mortar.sightY = undefined;
          if (sightSpeedRatio > 1) {
            sightSpeedRatio--;
          }
        }
      } else {
        oy *= 0.8;
        mortar.pos.x += mortar.vx * difficulty;
        if (
          (mortar.pos.x < 3 && mortar.vx < 0) ||
          (mortar.pos.x > 96 && mortar.vx > 0)
        ) {
          mortar.vx *= -1;
        }
        if (input.isJustPressed) {
          play("select");
          mortar.sightY = 90;
          multiplier = 1;
        }
      }
      if (shot.width != null) {
        shot.pos.y -= sqrt(difficulty) * 3;
        color("red");
        box(shot.pos.x, shot.pos.y + oy, shot.width, 6);
        if (shot.pos.y < -3) {
          shot.width = undefined;
        }
      }
      if (endCount > 0) {
        oy *= 0.5;
        if (endCount > 9) {
          end();
        }
      }
      color("black");
      char("a", mortar.pos.x, mortar.pos.y + oy);
      if (enemies.length === 0) {
        nextEnemyTicks = 0;
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        const vy = rnd(0.5, sqrt(difficulty) * 2) * 0.1;
        const x = rnd(20, 80);
        times(rndi(5, 9), () => {
          enemies.push({
            pos: vec(x + rnds(9), -280 + rnds(9)),
            vy: vy * rnd(0.9, 1.1),
          });
        });
        nextEnemyTicks = (99 * sqrt(enemies.length)) / difficulty;
      }
      color("red");
      let my = -200;
      remove(enemies, (e) => {
        const c = char("b", e.pos.x, e.pos.y + oy).isColliding.rect;
        if (e.pos.y > 99) {
          play("lucky");
          text("X", e.pos.x, 97);
          endCount++;
        } else {
          let vy = (e.vy * sqrt(120 - maxEnemyY)) / 4;
          if (mortar.sightY != null) {
            vy *= 0.3;
          }
          e.pos.y += vy;
          if (c.red) {
            play("powerUp");
            addScore(multiplier, e.pos.x, e.pos.y + oy);
            multiplier++;
            return true;
          }
          if (e.pos.y > my) {
            my = e.pos.y;
          }
        }
      });
      maxEnemyY = my;
    }
    window.update = update;
  },
  pumppress() {
    title = "PUMP PRESS";

    description = `
    [Tap]  Shot
    [Hold] Speed up
    `;

    characters = [
      `
     lll
     lccl
    rrrrrr
    rrrrrr
     llll
     lll
    `,
      `
        r
    llllrr
        r
    `,
      `
      ll
     ll ll
    yyyyy
    yyyyy
     ll ll
      ll
    `,
    ];

    options = {
      theme: "pixel",
      viewSize: { x: 200, y: 50 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 7,
    };

    /**
     * @type {{
     * x: number, vx: number, size: number, isPressed: boolean, pressedOfs: Vector
     * }[]}
     */
    let enemies;
    let nextEnemyDist;
    let rocketX;
    let isRocketGoing;
    let nextRocketDist;
    let shipX;
    let shipSpeed;
    let shotX;
    let shotRange;
    let pressedCount;
    let scr;

    function update() {
      if (!ticks) {
        enemies = [];
        nextEnemyDist = 0;
        rocketX = undefined;
        isRocketGoing = false;
        nextRocketDist = 30;
        shipX = 100;
        shipSpeed = 1;
        shotX = undefined;
        shotRange = 0;
        pressedCount = 0;
        scr = 0;
      }
      color("light_purple");
      rect(0, 20, 200, 1);
      rect(0, 29, 200, 1);
      color("black");
      shipX += difficulty * shipSpeed;
      shipSpeed += ((input.isPressed ? 1 : 0.5) - shipSpeed) * 0.1;
      if (input.isPressed) {
        particle(shipX, 25, 1, 2, PI, 0.3);
      }
      scr = difficulty * 0.1;
      if (shipX > 100) {
        scr += (shipX - 100) * 0.1;
      }
      shipX -= scr;
      char("a", shipX, 25);
      if (shotX == null && input.isJustPressed) {
        play("laser");
        shotX = shipX + 6;
        shotRange = 60;
      }
      if (shotX != null) {
        const s = difficulty * 3;
        shotX += s - scr;
        shotRange -= s;
        char("b", shotX, 25);
        if (shotRange < 0) {
          shotX = undefined;
        }
      }
      nextEnemyDist -= scr;
      if (nextEnemyDist < 0) {
        enemies.push({
          x: 205,
          vx: rnd(0.5, 0.4 + 0.1 * sqrt(difficulty)) * difficulty,
          size: 0,
          isPressed: false,
          pressedOfs: vec(rnds(2) - 4, rnds(2)),
        });
        nextEnemyDist = rnd(40 - sqrt(difficulty) * 10, 40) / sqrt(difficulty) + 3;
      }
      if (rocketX != null) {
        rocketX -= scr;
        if (isRocketGoing) {
          particle(rocketX, 25, 1, difficulty, 0, 0.4);
          rocketX -= difficulty;
        }
        const c = char("c", rocketX, 25).isColliding.char;
        if (!isRocketGoing && c.b) {
          isRocketGoing = true;
          shotX = undefined;
        }
        if (rocketX < 5) {
          if (pressedCount > 0) {
            play("explosion");
            addScore(((1 + pressedCount) * pressedCount) / 2, 20, 20);
            particle(rocketX, 25, pressedCount * 5, sqrt(pressedCount) * 0.5 + 2);
          }
          rocketX = undefined;
          pressedCount = 0;
        }
      } else {
        nextRocketDist -= scr;
        if (nextRocketDist < 0) {
          rocketX = 205;
          isRocketGoing = false;
          nextRocketDist = 100;
        }
      }
      remove(enemies, (e) => {
        let y = 24;
        if (!e.isPressed) {
          if (e.size > 0) {
            e.size -= difficulty * 0.02;
            if (e.size < 0) {
              e.size = 0;
            }
          } else {
            e.x += e.vx * (e.x < shipX ? 1 : -1);
          }
          e.x -= scr;
        } else {
          if (rocketX == null) {
            return true;
          }
          e.x = rocketX + e.pressedOfs.x;
          y += e.pressedOfs.y;
        }
        const s = ceil(e.size) * 2 + 2;
        color("red");
        rect(e.x - s, y - s, s * 2, 2);
        rect(e.x - s, y + s, s * 2, 2);
        rect(e.x - s, y - s, 2, s * 2);
        rect(e.x + s - 2, y - s, 2, s * 2);
        color("yellow");
        const c = rect(e.x - s, y, s * 2, 2).isColliding.char;
        if (!e.isPressed) {
          if (c.b) {
            shotX = undefined;
            e.size = ceil(e.size) + 1;
            if (e.size > 3) {
              play("explosion");
              color("red");
              particle(e.x, 25);
              return true;
            } else {
              play("hit");
            }
          }
          if (isRocketGoing && c.c) {
            e.isPressed = true;
            pressedCount++;
          }
          if (e.size === 0 && c.a) {
            play("powerUp");
            end();
          }
          return e.x < -5;
        }
      });
    }
    window.update = update;
  },
  raid() {
    title = "RAID";

    description = `
    [Hold]
     Speed up
    [Release]
     Bomb
    `;

    characters = [
      `
    ll
    lllll
    llllll
    `,
      `
    lll
    lll
    lll
    lll
     l
    `,
    ];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 400,
    };

    /**
     * @type {{
     * pos: Vector, vel: Vector, speed: number, downDist: number, bombVy: number,
     * }}
     */
    let ship;
    /** @type {{pos: Vector, vel: Vector}} */
    let bomb;
    /** @type {{height:number}[]} */
    let buildings;
    /** @type {{pos: Vector, vy: number}[]} */
    let fallings;
    /** @type {{pos: Vector, size: number}[]} */
    let clouds;
    let nextCloudDist;

    function update() {
      if (!ticks) {
        ship = {
          pos: vec(50, 15),
          vel: vec(1, 0),
          speed: 1,
          downDist: 0,
          bombVy: 0,
        };
        bomb = undefined;
        buildings = times(8, (i) => {
          return {
            height: rnd(10, 60),
          };
        });
        fallings = [];
        clouds = [];
        times(3, () => {
          addClouds(rnd(10, 90));
        });
        nextCloudDist = 0;
      }
      let scr = 0;
      if (ship.pos.y > 15) {
        scr += (ship.pos.y - 15) * 0.05;
      }
      nextCloudDist -= scr * 0.3;
      if (nextCloudDist < 0) {
        addClouds();
        nextCloudDist = rnd(20, 40);
      }
      color("light_blue");
      remove(clouds, (c) => {
        c.pos.y -= scr * 0.3;
        box(c.pos, c.size);
        return c.pos.y < -9;
      });
      if (input.isPressed) {
        ship.speed += 0.01;
      } else {
        ship.speed += (1 - ship.speed) * 0.2;
        if (bomb == null && ticks > 30 && input.isJustReleased) {
          play("powerUp");
          bomb = { pos: vec(ship.pos), vel: vec(ship.vel).mul(ship.speed) };
          ship.bombVy = 0.33;
        }
      }
      ship.pos.add(vec(ship.vel).mul(ship.speed));
      if (ship.vel.y === 0) {
        if (
          (ship.pos.x < 10 && ship.vel.x < 0) ||
          (ship.pos.x > 90 && ship.vel.x > 0)
        ) {
          play("select");
          ship.vel.y = 0.1;
          ship.downDist = difficulty;
        }
      } else {
        ship.vel.x += ((ship.pos.x < 50 ? 1 : -1) - ship.vel.x) * 0.05;
        ship.downDist -= ship.vel.y * ship.speed;
        if (ship.downDist < 0) {
          ship.vel.set(ship.pos.x < 50 ? 1 : -1, 0);
        }
      }
      ship.pos.y += ship.bombVy - scr;
      ship.bombVy *= 0.8;
      color("black");
      char(ship.vel.y === 0 ? "a" : "b", ship.pos, {
        mirror: { x: ship.vel.x < 0 ? -1 : 1 },
      });
      if (bomb != null) {
        bomb.vel.y += 0.1;
        bomb.vel.mul(0.99);
        bomb.pos.add(bomb.vel);
        bomb.pos.y -= scr;
        color("red");
        bar(bomb.pos, 3, 3, bomb.vel.angle);
        if (
          (bomb.pos.x < 0 && bomb.vel.x < 0) ||
          (bomb.pos.x > 99 && bomb.vel.x > 0)
        ) {
          bomb.vel.x *= -1;
        }
        if (bomb.pos.y > 99) {
          bomb = undefined;
        }
      }
      color("light_black");
      fallings.forEach((f) => {
        f.vy += 0.1;
        f.pos.y += f.vy - scr;
        rect(f.pos, 9, 10);
        return f.pos.y > 110;
      });
      buildings.forEach((b, i) => {
        b.height += scr;
        const x = i * 10 + 10;
        let c = ceil(b.height / 10);
        let y = 100 - b.height + c * 10;
        let isDestroyed = false;
        let multiplier = 1;
        times(c, () => {
          if (isDestroyed) {
            play("hit");
            fallings.push({ pos: vec(x, y), vy: -multiplier * 0.5 });
            addScore(multiplier, x + 5, y);
            multiplier++;
            y -= 10;
            return;
          }
          // @ts-ignore
          color(["green", "yellow", "purple", "cyan"][(i * 17) % 4]);
          const c = rect(x, y, 9, 10).isColliding;
          color("white");
          rect(x + 1, y + 1, 7, 3);
          rect(x + 1, y + 6, 7, 3);
          if (c.rect.red) {
            play("explosion");
            addScore(multiplier, x + 5, y);
            multiplier++;
            isDestroyed = true;
            b.height = 100 - y;
            color("red");
            particle(x + 5, y + 5, 19, 2);
            bomb = undefined;
          }
          if (c.rect.light_black) {
            play("hit");
            b.height = 100 - y;
            color("red");
            particle(x + 5, y + 5);
          }
          if (c.char.a || c.char.b) {
            play("explosion");
            end();
          }
          y -= 10;
        });
      });

      function addClouds(y = 110) {
        let x = rnd(-10, 90);
        const c = rndi(2, 5);
        times(c, () => {
          const size = rnd(7, 12);
          clouds.push({ pos: vec(x, y + rnds(3)), size });
          x += size * rnd(0.4, 0.6);
        });
      }
    }
    window.update = update;
  },
  scrambird() {
    title = "SCRAMBIRD";

    description = `
    [Tap]
     Fly & Shoot
    `;

    characters = [
      `
     rr
     rr
    yrry
    yrry
    y  y
    y  y
    `,
      `
     bbbb
    bbbbbb
     bbbb
     r  r
    r    r
    `,
      `
    pp
     l ll
     rlrrl
     rllll
       lr


    `,
      `

     l ll
     rlrrl
     rllll
     l lr
    pp
    `,
      `
    l l
    `,
    ];

    options = {
      theme: "pixel",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 3000,
    };

    /** @type {{x: number, height: number}[]} */
    let walls;
    let wallHeight;
    let wallHeightVel;
    /** @type {{pos: Vector, launchTicks: number}[]} */
    let missiles;
    /** @type {Vector[]} */
    let tanks;
    let nextTankDist;
    /** @type {{pos: Vector, vy: number}} */
    let ship;
    /** @type {Vector[]} */
    let shots;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let bombs;
    let fuel;
    let multiplier;

    function update() {
      if (!ticks) {
        walls = times(11, (i) => {
          return { x: i * 10, height: 10 };
        });
        wallHeight = 10;
        wallHeightVel = 0;
        missiles = [];
        tanks = [];
        nextTankDist = 10;
        ship = { pos: vec(10, 50), vy: 0 };
        shots = [];
        bombs = [];
        fuel = 50;
        multiplier = 1;
      }
      const scr = difficulty * 0.3;
      /** @type {Color} */
      // @ts-ignore
      const wallColor = ["purple", "blue", "green", "red"][floor(ticks / 420) % 4];
      color(wallColor);
      walls.forEach((w) => {
        w.x -= scr;
        if (w.x < -10) {
          w.x += 110;
          wallHeight += wallHeightVel;
          if (
            (wallHeight < 10 && wallHeightVel < 0) ||
            (wallHeight > 50 && wallHeightVel > 0)
          ) {
            wallHeightVel *= -1;
            wallHeight += wallHeightVel;
          } else if (rnd() < 0.2) {
            wallHeightVel = 0;
          } else if (rnd() < 0.3) {
            wallHeightVel = rnd() < 0.5 ? -10 : 10;
          }
          w.height = wallHeight;
          nextTankDist--;
          if (nextTankDist < 0) {
            tanks.push(vec(w.x + 5, 90 - w.height - 3));
            nextTankDist = rnd(1, 16);
          } else if (rnd() < 0.5) {
            missiles.push({
              pos: vec(w.x + 5, 90 - w.height - 3),
              launchTicks:
                rnd() < 0.5 / sqrt(difficulty) ? 9999 : rnd(200, 300) / difficulty,
            });
          }
        }
        rect(w.x, 90 - w.height, 9, w.height);
        rect(w.x, 0, 9, 5);
      });
      color("black");
      if (input.isJustPressed) {
        play(fuel > 0 ? "laser" : "hit");
        ship.vy -= difficulty * (fuel > 0 ? 0.5 : 0.1);
        shots.push(vec(ship.pos));
        bombs.push({ pos: vec(ship.pos), vel: vec(2 * sqrt(difficulty), 0) });
      }
      ship.vy += 0.015 * difficulty;
      ship.vy *= 0.98;
      ship.pos.y += ship.vy;
      if (
        char(addWithCharCode("c", ship.vy < 0 ? 0 : 1), ship.pos).isColliding.rect[
          wallColor
        ]
      ) {
        play("explosion");
        end();
      }
      color("red");
      particle(ship.pos.x - 2, ship.pos.y, 0.5, 0.5, PI, PI / 5);
      remove(shots, (s) => {
        s.x += 2 * sqrt(difficulty);
        if (char("e", s).isColliding.rect[wallColor]) {
          return true;
        }
        return s.x > 103;
      });
      color("cyan");
      remove(bombs, (b) => {
        b.vel.y += 0.1 * difficulty;
        b.vel.mul(0.9);
        b.pos.add(b.vel);
        if (bar(b.pos, 2, 2, b.vel.angle).isColliding.rect[wallColor]) {
          return true;
        }
      });
      remove(missiles, (m) => {
        m.pos.x -= scr;
        m.launchTicks--;
        if (m.launchTicks < 0) {
          m.pos.y -= difficulty * 0.5;
        }
        color("black");
        const c = char("a", m.pos).isColliding;
        if (c.char.e || c.rect.cyan) {
          play("hit");
          color("red");
          particle(m.pos);
          addScore(multiplier, m.pos);
          multiplier++;
          return true;
        }
        if (c.char.c || c.char.d) {
          play("explosion");
          end();
        }
        if (m.pos.x < -3 || m.pos.y < -3) {
          if (multiplier > 1) {
            multiplier--;
          }
          return true;
        }
      });
      color("black");
      remove(tanks, (t) => {
        t.x -= scr;
        const c = char("b", t).isColliding;
        if (c.char.e || c.rect.cyan) {
          play("powerUp");
          color("blue");
          particle(t);
          fuel = clamp(fuel + 10, 0, 50);
          return true;
        }
        if (c.char.c || c.char.d) {
          play("explosion");
          end();
        }
        return t.x < -3;
      });
      color("transparent");
      remove(shots, (s) => {
        const c = char("e", s).isColliding.char;
        return c.a || c.b;
      });
      remove(bombs, (b) => {
        const c = bar(b.pos, 2, 2, b.vel.angle).isColliding.char;
        return c.a || c.b;
      });
      fuel = clamp(fuel - difficulty * 0.025, 0, 50);
      color("yellow");
      text("FUEL", 10, 93);
      rect(40, 90, fuel, 6);
      color("blue");
      rect(40 + fuel, 90, 50 - fuel, 6);
    }
    window.update = update;
  },
  tlaser() {
    title = "T LASER";

    description = `
    [Slide]
     Move sight
    `;

    characters = [
      `
      gG
      gG
    L gG l
    LLgGll
     LgGl
     LgGl
    `,
      `
         r
     l  l
    l    l
    l    l
     l  l
    r
    `,
    ];

    options = {
      theme: "dark",
      isReplayEnabled: true,
      seed: 1,
    };

    let inputPressedPos;
    /** @type {{pos: Vector, pressedPos: Vector}} */
    let sight;
    /**
     * @type {{
     * pos: Vector, z: number, vel: Vector, lockIndex: number, lockTicks: number}[]}
     */
    let enemies;
    let nextEnemyTicks;
    let lockIndex;
    /**
     * @type {{
     * pos: Vector, z: number, vel: Vector, lockIndex: number, posHistory: Vector[],
     * }}
     */
    let laser;
    /** @type {{pos: Vector, z: number}[]} */
    let stars;
    let multiplier;
    let releasedPos = vec();

    function update() {
      if (!ticks) {
        if (!isReplaying) {
          sss.setTempo(90);
          sss.setQuantize(16);
          sss.playMml(bgm);
        }
        inputPressedPos = vec();
        sight = { pos: vec(50, 50), pressedPos: vec() };
        enemies = [];
        nextEnemyTicks = 0;
        lockIndex = 0;
        laser = undefined;
        stars = times(50, () => {
          return { pos: vec(rnd(99), rnd(-20, 120)), z: rnd(0.5, 3) };
        });
        multiplier = 1;
      }
      stars.forEach((s, i) => {
        s.pos.y += 0.3 / sqrt(s.z);
        if (s.pos.y > 120) {
          s.pos.y -= 140;
        }
        // @ts-ignore
        color(["light_cyan", "light_yellow", "light_red"][i % 3]);
        rect(s.pos, 1, 1);
      });
      color("black");
      if (input.isJustPressed) {
        inputPressedPos.set(input.pos);
        sight.pressedPos.set(sight.pos);
      }
      if (input.isJustReleased) {
        releasedPos.set(input.pos);
      }
      if (input.isPressed) {
        sight.pos.set(input.pos).sub(inputPressedPos).add(sight.pressedPos);
      } else if (input.pos.distanceTo(releasedPos) > 1) {
        sight.pos.set(input.pos);
      }
      sight.pos.clamp(0, 99, 0, 99);
      char("b", sight.pos);
      let ti = 9999999;
      let te;
      enemies.forEach((e) => {
        const li = e.lockIndex;
        if (li >= 0 && li < ti) {
          ti = li;
          te = e;
        }
      });
      if (laser == null && te != null) {
        play("explosion");
        laser = {
          pos: vec(50, 99),
          z: 1,
          vel: vec(0, -1),
          lockIndex: 0,
          posHistory: [vec(50, 99)],
        };
        color("black");
        particle(50, 99, 30, 3, -PI / 2, PI / 4);
        multiplier = 1;
      }
      if (laser != null) {
        let vz = 0;
        if (te != null) {
          // @ts-ignore
          laser.vel.add(vec(te.pos).sub(laser.pos).mul(0.5));
          laser.vel.mul(0.5);
          // @ts-ignore
          vz = (te.z - laser.z) * 0.1;
          laser.z += vz;
        } else {
          laser.vel.normalize().mul(5);
        }
        laser.pos.add(
          vec(laser.vel)
            .div(laser.z)
            .div(1 + abs(vz) * 9)
        );
        laser.posHistory.push(vec(laser.pos));
        if (laser.posHistory.length > 19) {
          laser.posHistory.shift();
        }
        let pp;
        laser.posHistory.forEach((p, i) => {
          if (pp != null) {
            color(rnd() < i / 9 ? "purple" : "black");
            const rs = 5 / laser.z;
            line(
              pp.x + rnds(rs),
              pp.y + rnds(rs),
              p.x + rnds(rs),
              p.y + rnds(rs),
              3 / laser.z
            );
          }
          pp = p;
        });
        const o = 99 / laser.z;
        if (!laser.pos.isInRect(-o, -o, 100 + o * 2, 100 + o * 2)) {
          laser = undefined;
          multiplier = 1;
        }
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        const c = rndi(3, 6);
        const vel = vec(0, rnds(0.2, 0.3)).mul(sqrt(difficulty));
        const pos = vec(rnd(10, 90), vel.y > 0 ? -5 : 105);
        const z = rnd(0.5, 3);
        vel.div(sqrt(z));
        times(c, () => {
          enemies.push({ pos: vec(pos), z, vel, lockIndex: -1, lockTicks: 9 });
          pos.y -= vel.y * 30;
        });
        nextEnemyTicks += rnd(60, 99) / difficulty;
      }
      remove(enemies, (e) => {
        e.pos.add(e.vel);
        const sc = 1 / sqrt(e.z);
        color("black");
        const c = char("a", e.pos, {
          scale: { x: sc, y: sc },
          mirror: { y: e.vel.y > 0 ? -1 : 1 },
        }).isColliding;
        if (e === te && c.rect.purple) {
          play("hit");
          particle(e.pos, 9, 2 / sqrt(e.z));
          addScore(multiplier, e.pos);
          multiplier++;
          return true;
        }
        if (e.lockIndex < 0 && c.char.b) {
          play("select");
          e.lockIndex = lockIndex;
          lockIndex++;
        }
        if (e.lockIndex >= 0) {
          if (e.lockTicks > 0) {
            e.lockTicks--;
          }
          let a = -PI / 2 - e.lockTicks * 0.3;
          const r = 5 + e.lockTicks * 5;
          times(4, (i) => {
            const pa = a;
            a += (PI * 2) / (3 + (1 / 8) * e.lockTicks);
            line(vec(r).rotate(pa).add(e.pos), vec(r).rotate(a).add(e.pos), 1);
          });
        }
        if (e.lockIndex < 0 && (e.vel.y < 0 ? e.pos.y < 0 : e.pos.y > 99)) {
          color("red");
          text("X", e.pos.x, clamp(e.pos.y, 5, 95), { scale: { x: 1.5, y: 1.5 } });
          play("random");
          gameOver();
        }
      });
      color("black");
      text(`x${multiplier}`, 3, 9);
    }

    function gameOver() {
      sss.stopMml();
      end();
    }

    const bgm = [
      "@synth@s734516504 v40 l4. o4 r16gr16 gr16>c r16<f+ r16g2.^8. r16 >a+ r16g",
      "@select@s339235601 v25 l16 o4 c+ccccccc c<g>ccdcdc cccccccc cc+8c+8c+rc+ r<g>cccccc c<g>c<ggg>cc <g+a+a+a+a+a+a+r g+ggg>cr<g>c",
      "@hit@d@s527705593 v50 l16 o4 cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8.",
      "@click@d@s404522195 v50 l16 o4 rcr4^16c rcr4.^16 cr4^16c rcr4.^16 cr4^16c rcr4.^16 cr4^16c rcr4.",
      "@explosion@d@s586342200 v40 l16 o4 r8cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr",
    ];
    window.update = update;
  },
  tpunch() {
    title = " T PUNCH";

    description = `
    [Tap]  Punch
    [Hold] Roll
    `;

    characters = [
      `
     bbbb
    ppbbbb
    ppprrr
     prrr
    `,
      `
    c   c
     ccc
    ccbcc
     ccc
    c   c
    `,
      `
     lll
    lyyyl
    l   l
    l b l
     lll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 90,
    };

    /**
     * @type {{
     * angle: number, av: number, length: number, targetLength: number,
     * isAttacking: boolean, isAlive: boolean[]
     * }}
     */
    let arm;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let enemies;
    let nextEnemyTicks;
    /** @type {{pos: Vector, vel: Vector, ticks: number}[]} */
    let bonuses;
    let multiplier;

    function update() {
      if (!ticks) {
        arm = {
          angle: 0,
          av: 0,
          length: 0,
          targetLength: 9,
          isAttacking: false,
          isAlive: times(6, () => true),
        };
        enemies = [];
        nextEnemyTicks = 0;
        bonuses = [];
        multiplier = 1;
      }
      const sd = sqrt(difficulty);
      const an = arm.isAlive.length;
      color("black");
      char("c", 49, 49);
      if (input.isJustPressed) {
        if (arm.length < 5) {
          play("select");
          arm.isAttacking = true;
        } else {
          play("laser");
        }
        multiplier = 1;
      }
      if (!input.isPressed || arm.length > 30) {
        arm.isAttacking = false;
      }
      arm.length +=
        ((input.isPressed ? 36 : 0) - arm.length) * 0.1 * sqrt(difficulty);
      if (input.isPressed) {
        arm.av += sqrt(difficulty) * 0.001;
      } else {
        arm.av += (0.03 * sqrt(difficulty) - arm.av) * 0.2;
      }
      arm.angle += arm.av;
      const sz = sqrt(arm.length) * 0.5 + 3;
      const p = vec();
      let a = arm.angle;
      arm.isAlive.forEach((ia) => {
        a += (PI * 2) / arm.isAlive.length;
        if (!ia) {
          return;
        }
        let r = 5;
        let ri = arm.length / 4;
        times(5, (i) => {
          let s = sz;
          if (i === 4 && arm.isAttacking) {
            color("red");
            s *= 1.5;
          } else {
            color("cyan");
          }
          box(p.set(50, 50).addWithAngle(a, r), s);
          r += ri;
        });
      });
      if (enemies.length === 0) {
        nextEnemyTicks = 0;
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        const pos = vec(rnd(99), rnd() < 0.5 ? -3 : 3);
        if (rnd() < 0.5) {
          pos.swapXy();
        }
        enemies.push({ pos, vel: vec(rnds(sd) * 0.3, rnds(sd) * 0.3) });
        nextEnemyTicks = rnd(60, 99) / difficulty;
      }
      const cp = vec(50, 50);
      remove(bonuses, (b) => {
        b.vel.addWithAngle(cp.angleTo(b.pos), sd * 0.002);
        b.vel.mul(0.98);
        b.pos.add(b.vel);
        const t = 60 / sd;
        color(b.ticks > t ? "black" : "light_blue");
        const c = char("b", b.pos).isColliding.rect;
        if (b.ticks > t && (c.red || c.cyan)) {
          play("coin");
          addScore(multiplier, b.pos);
          multiplier++;
          return true;
        }
        b.ticks++;
        return !b.pos.isInRect(-3, -3, 106, 106);
      });
      color("black");
      remove(enemies, (e) => {
        if (e.pos.distanceTo(50, 50) > 30) {
          e.vel.addWithAngle(e.pos.angleTo(50, 50), sd * 0.005);
          e.vel.mul(0.99);
        }
        e.pos.add(e.vel);
        const c = char("a", e.pos, {
          mirror: { x: e.vel.x > 0 ? 1 : -1 },
        }).isColliding;
        if (c.rect.red) {
          play("powerUp");
          let a = rnd(PI * 2);
          times(16, (i) => {
            bonuses.push({
              pos: vec(e.pos),
              vel: vec(i * 0.05).rotate(i),
              ticks: 0,
            });
          });
          let ai = rndi(an);
          for (let i = 0; i < an; i++) {
            if (!arm.isAlive[ai]) {
              arm.isAlive[ai] = true;
              break;
            }
            ai = wrap(ai + 1, 0, an);
          }
          return true;
        }
        if (c.rect.cyan) {
          play("explosion");
          return true;
        }
        if (c.char.c) {
          play("lucky");
          end();
        }
      });
      let ac = 0;
      a = arm.angle;
      arm.isAlive.forEach((ia, j) => {
        a += (PI * 2) / an;
        if (!ia) {
          return;
        }
        ac++;
        let r = 5;
        let ri = arm.length / 4;
        times(5, (i) => {
          if (i === 4 && arm.isAttacking) {
            return;
          }
          color("transparent");
          if (box(p.set(50, 50).addWithAngle(a, r), sz).isColliding.char.a) {
            color("cyan");
            particle(p, 9, 2);
            arm.isAlive[j] = false;
          }
          r += ri;
        });
      });
      if (ac === 0) {
        play("lucky");
        end();
      }
    }
    window.update = update;
  },
  aerialbar() {
    title = "AERIAL BAR";

    description = `
    [Tap]  Jump
    [Hold] Fly
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 9000,
    };

    /**
     * @type {{
     * x: number, length: number, angle: number, angleVel: number, isHeld: boolean
     * }[]}
     */
    let bars;
    let nextBarDist;
    /**
     * @type {{
     * pos: Vector, length: number, angle: number, angleVel: number,
     * center: number, bar: any, vel: Vector,
     * }}
     */
    let player;
    let flyingTicks;
    let ceilingY;
    let targetCeilingY;

    function update() {
      if (!ticks) {
        bars = [{ x: 50, length: 50, angle: PI / 2, angleVel: 0.03, isHeld: true }];
        nextBarDist = 0;
        player = {
          pos: vec(),
          length: 10,
          angle: 0,
          angleVel: 0,
          center: 0.2,
          bar: bars[0],
          vel: vec(),
        };
        flyingTicks = 0;
        ceilingY = targetCeilingY = 10;
      }
      ceilingY += (targetCeilingY - ceilingY) * 0.1;
      color("light_cyan");
      rect(0, 0, 100, ceilingY);
      color("light_blue");
      rect(0, 90, 100, 10);
      let scr = difficulty * 0.02;
      if (player.pos.x > 50) {
        scr += (player.pos.x - 50) * 0.1;
      }
      player.pos.x -= scr;
      if (player.bar != null) {
        const b = player.bar;
        player.pos.set(b.x, ceilingY).addWithAngle(b.angle, b.length);
        player.angleVel += b.angleVel * b.length * 0.003;
        if (b.x < 0) {
          color("red");
          text("X", 3, ceilingY);
          play("explosion");
          end();
        }
        if (input.isJustPressed) {
          play("select");
          player.vel
            .set()
            .addWithAngle(
              b.angle + PI / 2,
              (b.angleVel * b.length + player.angleVel * 3) * sqrt(difficulty)
            )
            .add(0, -sqrt(difficulty) * 0.5);
          player.bar = undefined;
          flyingTicks = 1;
        }
      } else {
        flyingTicks += difficulty;
        player.pos.add(player.vel);
        player.vel.y += (input.isPressed ? 0.01 : 0.1) * sqrt(difficulty);
        player.vel.mul(input.isPressed ? 0.99 : 0.95);
        if (player.pos.y > 89) {
          play("hit");
          player.vel.y *= -1.5;
          player.pos.y = 88;
          targetCeilingY += 10;
          flyingTicks = -9999;
          bars.forEach((b) => {
            b.isHeld = false;
          });
        }
        if (player.pos.x < 0) {
          color("red");
          text("X", 3, player.pos.y);
          play("explosion");
          end();
        }
      }
      player.angleVel *= 0.99;
      player.angle += player.angleVel;
      color("cyan");
      if (
        bar(player.pos, player.length, 4, player.angle, player.center).isColliding
          .rect.light_cyan &&
        player.vel.y < 0
      ) {
        player.vel.y *= -0.5;
      }
      nextBarDist -= scr;
      if (nextBarDist < 0) {
        const length = rnd(20, 50);
        bars.push({
          x: 110,
          length,
          angle: PI / 2 - rnd(PI / 4),
          angleVel: rnds(0.02, 0.04),
          isHeld: false,
        });
        nextBarDist = length + rnd(20);
      }
      remove(bars, (b) => {
        b.x -= scr;
        b.angleVel += cos(b.angle) * b.length * 0.00005 * sqrt(difficulty);
        b.angle += b.angleVel;
        color("black");
        const p = vec(b.x, ceilingY).addWithAngle(b.angle, b.length);
        line(b.x, ceilingY, p);
        color(b.isHeld ? "black" : "blue");
        const c = box(p, 5).isColliding.rect;
        if (c.light_blue) {
          play("explosion");
          color("red");
          text("X", p);
          end();
        }
        if (!b.isHeld && player.bar == null && c.cyan) {
          play("powerUp");
          if (flyingTicks > 0) {
            addScore(ceil(flyingTicks), p);
          }
          player.bar = b;
          b.isHeld = true;
          targetCeilingY = clamp(targetCeilingY - 5, 10, 99);
        }
        return b.x < -30;
      });
    }
    window.update = update;
  },
  baroll() {
    title = "BAROLL";

    description = `
    [Tap]  Jump
    [Hold] Slow down
    `;

    characters = [
      `
     llll
    l    l
    l ll l
    llllll
    llllll
     llll
    `,
      `
      l
      l
     lll
     l l
      l
     l
    `,
      `
        l
       l
     lllll
    l ll
     l  l
    l   l
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 9,
    };

    /** @type {{pos: Vector, vy: number, speed: number, mode: "fall" | "roll", angle: number }[]} */
    let barrels;
    let barrelAddingTicks;
    /** @type {Vector} */
    let pos;
    /** @type {Vector} */
    let vel;
    /** @type { "run" | "jump"} */
    let mode;
    let bx;
    let anim;

    function update() {
      if (!ticks) {
        barrels = [];
        barrelAddingTicks = 0;
        pos = vec(9, 86);
        vel = vec();
        mode = "run";
        bx = 0;
        anim = 0;
      }
      rect(0, 90, 200, 9);
      const df = sqrt(difficulty);
      barrelAddingTicks -= df;
      if (barrelAddingTicks < 0) {
        play("laser");
        barrels.push({
          pos: vec(rnd(mode === "run" ? 10 : 100, 200), -5),
          vy: 0,
          speed: rnd(1, df),
          mode: "fall",
          angle: rnd(99),
        });
        barrelAddingTicks += rndi(30, 90);
      }
      vel.x = df * (input.isPressed ? 1 : 2);
      addScore(vel.x - df);
      barrels = barrels.filter((b) => {
        if (b.mode === "fall") {
          b.vy += b.speed * 0.2;
          b.vy *= 0.92;
          b.pos.y += b.vy * sqrt(df);
          if (b.pos.y > 85) {
            play("select");
            b.pos.y = 86;
            b.mode = "roll";
          }
        } else {
          b.pos.x -= b.speed * df;
          b.angle += b.speed * df * 0.2;
        }
        b.pos.x -= vel.x;
        char("a", b.pos, { rotation: 3 - floor(b.angle % 4) });
        return b.pos.x > -5;
      });
      if (mode === "run") {
        if (input.isJustPressed) {
          play("jump");
          mode = "jump";
          vel.y = -3.6;
        }
      } else {
        pos.y += vel.y;
        vel.y += input.isPressed ? 0.1 : 0.2;
        if (pos.y > 85) {
          pos.y = 86;
          if (input.isPressed) {
            play("jump");
            vel.y = -3;
          } else {
            mode = "run";
          }
        }
      }
      anim += df * (input.isPressed ? 0.1 : 0.2) * (mode === "run" ? 1 : 0.5);
      if (char(addWithCharCode("b", floor(anim % 2)), pos).isColliding.char.a) {
        play("explosion");
        end();
      }
      bx -= vel.x;
      if (bx < -9) {
        bx += 200;
      }
      color("light_black");
      rect(bx, 90, 3, 9);
      color("black");
    }
    window.update = update;
  },
  bottop() {
    title = "BOTTOP";

    description = `
    [Tap]  Jump
    [Hold] Fly
    `;

    characters = [
      `
      ll
      l
     llll
    l l
     l  l
    l  l
    `,
      `
      ll
      l
     lll
      l
      ll
     ll
    `,
      `
      ll
    l l  l
     llll
      l
     l lll
    l
    `,
      `
    ll  ll
     llll
    llllll
    llllll
      ll
      ll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
      theme: "pixel",
    };

    let y;
    let vy;
    let isJumping;
    let spikes;
    let spikeAddDist;
    let scrolling;

    function update() {
      if (!ticks) {
        y = vy = 0;
        isJumping = false;
        spikes = [];
        spikeAddDist = 0;
        scrolling = 1;
      }
      scrolling = difficulty;
      score += scrolling / 10;
      spikeAddDist -= scrolling;
      if (spikeAddDist < 0) {
        const y = rnd() < 0.33 ? (rnd() < 0.5 ? 8 : 92) : rnd(8, 92);
        spikes.push({ p: vec(103, y) });
        spikeAddDist += rnd(30, 60);
      }
      color("red");
      spikes = spikes.filter((s) => {
        s.p.x -= scrolling;
        char("d", s.p, { rotation: floor(ticks / 10) });
        return s.p.x > -3;
      });
      if (!isJumping && input.isPressed) {
        play("powerUp");
        isJumping = true;
        vy = 3;
      }
      if (isJumping) {
        vy -= input.isPressed ? 0.1 : 0.3;
        y += vy;
        if (y < 0) {
          y = 0;
          isJumping = false;
        }
      }
      color("black");
      const c = isJumping ? "c" : addWithCharCode("a", floor(ticks / 15) % 2);
      if (
        char(c, 9, 8 + y, { mirror: { y: -1 } }).isColliding.char.d ||
        char(c, 9, 92 - y).isColliding.char.d
      ) {
        play("explosion");
        end();
      }
      color("light_blue");
      rect(0, 0, 99, 5);
      rect(0, 95, 99, 5);
    }
    window.update = update;
  },
  ctower() {
    title = "C TOWER";

    description = `
    [Hold] Climb
    `;

    characters = [
      `
      ll
      l  l
    lllll
      l
    ll ll
         l
    `,
      `
      ll
    l l
     lllll
      l
     l lll
    l
    `,
    ];

    options = {
      theme: "crt",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 50,
    };

    /**
     * @type {{
     * angle: number, va: number, tva: number,
     * y: number, height: number, speed: number
     * }}
     */
    let player;
    /**
     * @type {{
     * angle: number, y: number, width: number,
     * isFloating: boolean, isBonus: boolean
     * }[]}
     */
    let walls;
    let nextWallDist;
    let nextBonusCount;
    let multiplier;
    const radius = 40;

    function update() {
      if (!ticks) {
        player = { angle: 0, height: 0, y: 80, va: -1, tva: -1, speed: 3 };
        walls = [];
        nextWallDist = 0;
        nextBonusCount = 1;
        multiplier = 1;
      }
      if (input.isJustPressed) {
        play("laser");
      }
      player.speed +=
        ((input.isPressed ? 9 : 1) * sqrt(difficulty) - player.speed) * 0.2;
      player.va += (player.tva - player.va) * 0.2;
      if (player.y > 80) {
        player.y -= 0.01;
      }
      player.angle += player.va * sqrt(difficulty) * 0.05;
      const scr = player.speed * 0.3;
      player.height += scr;
      nextWallDist -= scr;
      if (nextWallDist < 0) {
        let isBonus = false;
        nextBonusCount--;
        if (nextBonusCount < 0) {
          isBonus = true;
          nextBonusCount = rnd(9, 12);
        }
        walls.push({
          angle: rnd(PI * 2),
          width: (rnd(0.5, 1) * PI) / 2,
          y: -5,
          isFloating: isBonus || rnd() < 0.3,
          isBonus,
        });
        nextWallDist += rnd(30, 40);
      }
      walls.forEach((w) => {
        w.y += scr;
        const wa = player.angle - w.angle;
        const fa = clamp(wrap(wa - w.width / 2, 0, PI * 2), PI / 2, (PI / 2) * 3);
        const ta = clamp(wrap(wa + w.width / 2, 0, PI * 2), PI / 2, (PI / 2) * 3);
        if (fa < ta) {
          const fx = sin(fa) * radius * (w.isFloating ? 1.2 : 1.1);
          const tx = sin(ta) * radius * (w.isFloating ? 1.2 : 1.1);
          color(w.isBonus ? "yellow" : "purple");
          rect(fx + 50, w.y, tx - fx, -5);
        }
      });
      const ho = (player.height % 400) - 100;
      color("cyan");
      rect(50 - radius, ho, radius * 2, -100);
      rect(50 - radius, (ho + 200) % 400, radius * 2, -100);
      color("light_cyan");
      rect(50 - radius, (ho + 100) % 400, radius * 2, -100);
      rect(50 - radius, (ho + 300) % 400, radius * 2, -100);
      color("white");
      let a = wrap(player.angle, -PI, PI);
      if (a > -PI / 2 && a < PI / 2) {
        rect(50 + sin(a) * radius, ho, 1, -100);
      }
      a = wrap(player.angle + PI / 2, -PI, PI);
      if (a > -PI / 2 && a < PI / 2) {
        rect(50 + sin(a) * radius, (ho + 100) % 400, 1, -100);
      }
      a = wrap(player.angle + PI, -PI, PI);
      if (a > -PI / 2 && a < PI / 2) {
        rect(50 + sin(a) * radius, (ho + 200) % 400, 1, -100);
      }
      a = wrap(player.angle + (PI / 2) * 3, -PI, PI);
      if (a > -PI / 2 && a < PI / 2) {
        rect(50 + sin(a) * radius, (ho + 300) % 400, 1, -100);
      }
      walls.forEach((w) => {
        if (w.isFloating) {
          const wa = player.angle - w.angle;
          const fa = clamp(wrap(wa - w.width / 2, -PI, PI), -PI / 2, PI / 2);
          const ta = clamp(wrap(wa + w.width / 2, -PI, PI), -PI / 2, PI / 2);
          if (fa < ta) {
            const fx = sin(fa) * radius * 1.2;
            const tx = sin(ta) * radius * 1.2;
            color(w.isBonus ? "light_yellow" : "light_purple");
            const cfx = clamp(fx + 53, 50 - radius, 50 + radius);
            const ctx = clamp(tx + 53, 50 - radius, 50 + radius);
            rect(cfx, w.y + (w.isFloating ? 6 : 2), ctx - cfx, -5);
          }
        }
      });
      color("black");
      char(
        addWithCharCode("a", floor(player.height / 9) % 2),
        50 + 30 * player.va,
        player.y,
        { mirror: { x: player.va < 0 ? 1 : -1 } }
      );
      if (player.y > 97) {
        play("explosion");
        end();
      }
      remove(walls, (w) => {
        const wa = player.angle - w.angle;
        const fa = clamp(wrap(wa - w.width / 2, -PI, PI), -PI / 2, PI / 2);
        const ta = clamp(wrap(wa + w.width / 2, -PI, PI), -PI / 2, PI / 2);
        if (fa < ta) {
          const fx = sin(fa) * radius * (w.isFloating ? 1.2 : 1.1);
          const tx = sin(ta) * radius * (w.isFloating ? 1.2 : 1.1);
          if (!w.isFloating) {
            color("light_purple");
            const cfx = clamp(fx + 51, 50 - radius, 50 + radius);
            const ctx = clamp(tx + 51, 50 - radius, 50 + radius);
            rect(cfx, w.y + 2, ctx - cfx, -5);
          }
          color(w.isBonus ? "yellow" : "purple");
          const c = rect(fx + 50, w.y, tx - fx, -5).isColliding.char;
          if (c.a || c.b) {
            if (w.isBonus) {
              play("powerUp");
              multiplier++;
              w.isBonus = false;
            } else if (!w.isFloating) {
              play("coin");
              player.angle =
                player.tva > 0
                  ? w.angle - w.width / 2 - 0.7
                  : w.angle + w.width / 2 + 0.7;
              player.tva *= -1;
              player.y = clamp(w.y + 6, 0, 99);
            }
          }
        }
        return w.y > 105;
      });
      color("black");
      text(`x${multiplier}`, 3, 9);
      addScore(scr * multiplier);
    }
    window.update = update;
  },
  floater() {
    title = "FLOATER";

    description = `
    [Tap] Jump
    [Hold] Fly
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      seed: 1,
      isReplayEnabled: true,
    };

    let floaters;
    let player;
    let floaterAddDist;
    let fy;

    function update() {
      if (ticks === 0) {
        fy = 50;
        floaters = [];
        player = {
          p: vec(105, 10),
          v: vec(),
          on: undefined,
        };
        floaterAddDist = 0;
      }
      if (floaterAddDist <= 0) {
        const r = rnd(10, 20);
        if (fy < 30 + r) {
          fy = 30 + r + (30 + r - fy);
        } else if (fy > 80 - r) {
          fy = 80 - r - (fy - (80 - r));
        }
        floaters.push({
          cp: vec(105, fy),
          p: vec(),
          a: rnd(PI * 2),
          r,
          v: rnd(0.05, 0.1) * difficulty,
          isValid: true,
        });
        fy += rnds(20);
        floaterAddDist += rnd(20, 40);
      }
      let sc = difficulty * 0.1;
      if (player.p.x > 30) {
        sc += (player.p.x - 30) * 0.05;
      }
      floaterAddDist -= sc;
      color("light_black");
      rect(0, 0, 99, 5);
      floaters = floaters.filter((f) => {
        f.cp.x -= sc;
        if (f.cp.x < -10) {
          return false;
        }
        color(f.isValid ? "blue" : "light_blue");
        f.p.set(f.cp.x, f.cp.y + sin(f.a) * f.r);
        box(f.p, 15, 5);
        f.a += f.v;
        return true;
      });
      player.p.x -= sc;
      addScore(sc);
      if (player.on != null) {
        player.p.y = player.on.p.y - 6;
      } else {
        player.v.y += input.isPressed ? 0.05 : 0.2;
        player.p.add(player.v);
      }
      color("green");
      const pc = box(player.p, 7, 7);
      if (player.on != null) {
        if (input.isJustPressed) {
          player.v.x = 1;
          player.v.y = cos(player.on.a) * player.on.v * 20 - 1;
          player.on.isValid = false;
          player.on = undefined;
          play("jump");
        }
      } else {
        if (pc.isColliding.rect.light_black && player.v.y < 0) {
          player.v.y *= -0.25;
        }
        if (pc.isColliding.rect.blue) {
          play("laser");
          floaters.forEach((f) => {
            if (abs(f.p.x - player.p.x) < 12) {
              player.on = f;
            }
          });
        }
      }
      if (player.p.y > 99 || player.p.x < 0) {
        play("explosion");
        end();
      }
    }
    window.update = update;
  },
  floors5() {
    title = "FLOORS 5";

    description = `
    [Tap]  Jump / Double Jump
    [Hold] Fly
    `;

    characters = [
      `



     l  l
    l ll l
     l  l
    `,
      `
     lll
    l l ll
    llllll
    l ll l


    `,
      `
     llll
    llllll
    llllll
    llllll
    llllll
     llll
    `,
      `
     llll
    l    l
    l    l
    l    l
    l    l
     llll
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 7,
    };

    /**
     * @type { {pos: Vector, width: number, index: number,
     *  paintFrom: number, paintTo:number }[] }
     */
    let floors;
    /** @type { Color[] } */
    const colors = ["red", "green", "blue", "yellow", "purple"];
    /**
     * @type { {pos:Vector, vel: Vector, floor: any,
     * by: number, bvy: number, fallTicks: number, jumpCount: number }}
     */
    let car;
    let landedColors;
    let multiplier;

    function update() {
      if (!ticks) {
        floors = times(5, (i) => {
          return {
            pos: vec([25, 52, 105, 160, 220][i], [30, 50, 70, 60, 40][i]),
            width: [10, 35, 30, 30, 50][i],
            index: i,
            paintFrom: 0,
            paintTo: 0,
          };
        });
        car = {
          pos: vec(10, 10),
          vel: vec(1, 0),
          floor: undefined,
          by: 0,
          bvy: 0,
          fallTicks: -99,
          jumpCount: 0,
        };
        landedColors = times(5, () => false);
        multiplier = 1;
      }
      floors.forEach((f, i) => {
        if (f.pos.x + f.width < 0) {
          f.pos.set(rnd(200, 250), rnd(30, 90));
          f.width = rnd(20, 60);
          f.paintFrom = f.paintTo = 0;
        }
        color(colors[i]);
        f.pos.x -= car.vel.x;
        rect(f.pos, f.width, 6);
        color("white");
        rect(f.pos.x + 1, f.pos.y + 1, f.width - 2, 4);
        color(colors[i]);
        rect(f.pos.x + f.paintFrom, f.pos.y + 1, f.paintTo - f.paintFrom, 4);
      });
      car.vel.x += difficulty * 0.02;
      if (car.floor == null) {
        car.vel.y += input.isPressed ? 0.03 : 0.18;
      }
      car.pos.y += car.vel.y;
      car.bvy -= car.by * 0.1;
      car.by += car.bvy;
      car.by *= 0.9;
      car.fallTicks--;
      color("black");
      const cr = char("a", car.pos.x, clamp(car.pos.y, 0, 999)).isColliding.rect;
      const crb = char("b", car.pos.x, car.pos.y + car.by).isColliding.rect;
      if (car.floor == null) {
        colors.forEach((c, i) => {
          if (cr[c] || crb[c]) {
            if (car.vel.y >= 0) {
              play("select");
              car.floor = floors[i];
              car.pos.y = car.floor.pos.y - 3;
              car.vel.y = 0;
              car.vel.x = sqrt(difficulty);
              car.floor.paintFrom = clamp(car.pos.x - 5 - car.floor.pos.x, 0, 999);
              car.jumpCount = 0;
              landedColors[i] = true;
            } else {
              play("hit");
              car.pos.y = floors[i].pos.y + 9 - car.by;
              car.vel.y *= -0.7;
            }
          }
        });
        if (
          car.floor == null &&
          (car.fallTicks > -9 || car.jumpCount < 2) &&
          input.isJustPressed
        ) {
          play("jump");
          car.vel.y = -2;
          car.vel.x = sqrt(difficulty);
          car.bvy = -2;
          car.jumpCount++;
        }
      } else {
        if (input.isJustPressed) {
          play("jump");
          addFloorScore(car.floor);
          car.floor.pos.x = -999;
          car.floor = undefined;
          car.vel.y = -2;
          car.vel.x = sqrt(difficulty);
          car.bvy = -2;
          car.jumpCount++;
        } else if (car.floor.pos.x + car.floor.width < car.pos.x - 3) {
          addFloorScore(car.floor);
          car.floor.pos.x = -999;
          car.floor = undefined;
          car.vel.x = sqrt(difficulty);
          car.fallTicks = 0;
          car.jumpCount = 0;
        } else {
          car.floor.paintTo = clamp(
            car.pos.x + 5 - car.floor.pos.x,
            0,
            car.floor.width
          );
        }
      }
      let isAll = true;
      landedColors.forEach((lc, i) => {
        color(colors[i]);
        char(lc ? "c" : "d", i * 7 + 3, 96);
        isAll = lc && isAll;
      });
      if (isAll) {
        play("coin");
        multiplier++;
        landedColors = times(5, () => false);
      }
      if (multiplier > 1) {
        color("black");
        text(`x${multiplier}`, 45, 96);
      }
      if (car.pos.y > 99) {
        play("explosion");
        end();
      }

      function addFloorScore(f) {
        play("powerUp");
        const w = f.paintTo - f.paintFrom;
        const m = w >= f.width ? 3 : 1;
        let y = f.pos.y - (m > 1 ? 7 : 0);
        const s = clamp(floor(w) * multiplier, 0, 999);
        for (let i = 0; i < m; i++) {
          addScore(s, f.pos.x + f.width + 15, y);
          y += 7;
        }
      }
    }
    window.update = update;
  },
  froooog() {
    title = "FROOOOG";

    description = `
    [Hold]    Bend
    [Release] Jump
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 101,
    };

    /**
     * @type {{
     * y: number, vx: number, width: number, color: Color,
     * interval: number, ticks: number
     * }[]}
     */
    let lanes;
    let nextEmptyLaneCount;
    /** @type {{pos: Vector, vx: number, width: number, color: Color}[]} */
    let cars;
    let nextLaneY;
    /**
     * @type {{
     * y: number, py: number, targetY: number, isSafe: boolean
     * state: "stop" | "bend" | "jump"
     * }}
     */
    let frog;

    function update() {
      if (!ticks) {
        lanes = [];
        cars = [];
        nextLaneY = 90;
        nextEmptyLaneCount = 0;
        times(3, () => addLane(true));
        times(7, () => addLane());
        times(99, () => updateLanes());
        frog = { y: 95, py: 0, targetY: 0, state: "stop", isSafe: true };
      }
      let scr = difficulty * 0.02;
      if (frog.y < 90) {
        scr += (90 - frog.y) * 0.1;
      }
      if (frog.y > 103) {
        play("explosion");
        end();
      }
      lanes.forEach((l) => {
        l.y += scr;
      });
      cars.forEach((c) => {
        c.pos.y += scr;
      });
      nextLaneY += scr;
      if (nextLaneY > -50) {
        addLane();
      }
      frog.y += scr;
      frog.py += scr;
      frog.targetY += scr;
      updateLanes();
      if (frog.state === "stop") {
        drawFrog();
        if (input.isPressed) {
          play("select");
          frog.state = "bend";
          frog.targetY = frog.y - 3;
        }
      }
      if (frog.state === "bend") {
        frog.targetY -= sqrt(difficulty) * 0.7;
        color("light_black");
        rect(49, frog.targetY, 1, frog.y - frog.targetY);
        drawFrog();
        let ty = frog.targetY;
        for (let i = 0; i < lanes.length; i++) {
          const l = lanes[i];
          if (l.y > frog.targetY) {
            ty = l.y - 5;
          }
        }
        color("light_black");
        box(50, ty, 3, 5);
        if (input.isJustReleased || frog.targetY < 9) {
          play("powerUp");
          frog.state = "jump";
          frog.targetY = ty;
          frog.py = frog.y;
        }
      }
      if (frog.state === "jump") {
        frog.y -= sqrt(difficulty) * 1.5;
        const scale =
          sin(((frog.y - frog.targetY) / (frog.py - frog.targetY)) * PI) + 1;
        drawFrog(scale);
        if (frog.y < frog.targetY) {
          play("hit");
          color("transparent");
          frog.y = frog.targetY;
          const isf = box(50, frog.y, 1).isColliding.rect.light_green;
          const lc = isf || frog.isSafe ? 0 : ceil((frog.py - frog.y - 1) / 10);
          addScore(lc * lc, 50, frog.y);
          frog.state = "stop";
          frog.isSafe = isf;
        }
      }

      function drawFrog(scale = 1) {
        const y = frog.y;
        color("green");
        const c = box(50, y, 3 * scale, 5 * scale).isColliding.rect;
        if (scale === 1 && (c.red || c.yellow || c.purple || c.blue || c.cyan)) {
          play("explosion");
          end();
        }
        const ox = 2 * scale;
        const oy = 2 * scale * scale;
        const w = 2 * scale;
        const h = 3 * scale;
        box(50 - ox, y - oy, w, h);
        box(49 + ox, y - oy, w, h);
        box(50 - ox, y + oy, w, h);
        box(49 + ox, y + oy, w, h);
      }

      function updateLanes() {
        remove(lanes, (l) => {
          if (l.ticks > 999) {
            color("light_green");
            box(50, l.y + 5, 100, 9);
          } else {
            color("light_black");
            box(50, l.y, 100, 1);
          }
          l.ticks--;
          if (l.ticks < 0) {
            cars.push({
              pos: vec(l.vx < 0 ? 99 + l.width / 2 : -l.width / 2, l.y + 5),
              vx: l.vx,
              width: l.width,
              color: l.color,
            });
            l.ticks = l.interval * rnd(0.9, 1.6);
          }
          return l.y > 99;
        });
        remove(cars, (c) => {
          c.pos.x += c.vx;
          color(c.color);
          box(c.pos, c.width, 7);
          return c.pos.x < -c.width || c.pos.x > 99 + c.width || c.pos.y > 103;
        });
      }

      function addLane(isEmpty = false) {
        nextEmptyLaneCount--;
        const vr = sqrt(difficulty) + 0.1;
        const vx = (rnd(vr) * rnd(vr) * rnd(vr) + 1) * 0.3 * (rnd() < 0.5 ? -1 : 1);
        const width = rndi(9, 19);
        const interval = width + rnd(40, 90) / abs(vx);
        lanes.push({
          y: nextLaneY,
          vx,
          width,
          // @ts-ignore
          color: ["red", "purple", "yellow", "blue", "cyan"][rndi(5)],
          interval,
          ticks: nextEmptyLaneCount < 0 || isEmpty ? 9999999 : rnd(interval / 2),
        });
        nextLaneY -= 10;
        if (nextEmptyLaneCount < 0) {
          nextEmptyLaneCount = rndi(9, 16);
        }
      }
    }
    window.update = update;
  },
  graveler() {
    title = "GRAVELER";

    description = `
    [Hold]
     Reverse gravity
    `;

    characters = [
      `
    l
     lll
    ll  ll
     ll
    `,
    ];

    options = {
      theme: "crt",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 29,
    };

    /** @type { {pos: Vector, width: number}[]} */
    let walls;
    /** @type { { y: number, vy: number, w: number, wy: number}} */
    let nextWall;
    let nextWallDist;
    let nextWallIndex;
    const sx = 10;
    let sy;
    let svy;
    let grvOfs;
    /** @type { {pos: Vector, type: "coin" | "spike"}[]} */
    let objs;
    let nextObjDist;
    let coinCount;
    let coinY;
    let multiplier;

    function update() {
      if (!ticks) {
        walls = times(11, (i) => {
          return {
            pos: vec(i * 10, 50),
            width: 60,
          };
        });
        nextWall = { y: 50, vy: 0, w: 60, wy: 0 };
        nextWallDist = 10;
        nextWallIndex = 0;
        grvOfs = 0;
        sy = 65;
        svy = 0;
        objs = times(5, (i) => {
          return {
            pos: vec(i * 7 + 15, 65),
            type: "coin",
          };
        });
        nextObjDist = 10;
        coinCount = 0;
        multiplier = 1;
      }
      if (ticks % 600 === 0) {
        sss.stopBgm();
        sss.setTempo(clamp(120 + (ticks / 600) * 10, 120, 240));
        if (!isReplaying) {
          sss.playBgm();
        }
      }
      const scr = difficulty * 0.5;
      walls.forEach((w) => {
        color("blue");
        rect(w.pos.x, 0, 11, w.pos.y - w.width / 2);
        rect(w.pos.x, w.pos.y + w.width / 2, 11, 101 - w.pos.y - w.width / 2);
        color(input.isPressed ? "purple" : "cyan");
        for (let y = w.pos.y - w.width / 2 + grvOfs; y < w.pos.y; y += 10) {
          rect(w.pos.x, y, 10, 1);
        }
        for (let y = w.pos.y + w.width / 2 - grvOfs; y > w.pos.y; y -= 10) {
          rect(w.pos.x, y, 10, 1);
        }
        if (sx >= w.pos.x && sx < w.pos.x + 10) {
          let f = sy < w.pos.y ? -1 : 1;
          if (input.isPressed) {
            f *= -1.5;
          }
          svy += sqrt(difficulty) * f * 0.015;
        }
        w.pos.x -= scr;
      });
      grvOfs = wrap(grvOfs + difficulty * (input.isPressed ? 0.25 : -0.16), 0, 10);
      nextWallDist -= scr;
      if (nextWallDist <= 0) {
        const w = walls[nextWallIndex];
        nextWallIndex = wrap(nextWallIndex + 1, 0, 11);
        nextWall.vy += rnds(0.2);
        nextWall.y += nextWall.vy;
        nextWall.wy += rnds(0.2);
        nextWall.w += nextWall.wy;
        if (nextWall.y - nextWall.w / 2 < 20 && nextWall.vy < 0) {
          nextWall.vy += 1;
        }
        if (nextWall.y + nextWall.w / 2 > 80 && nextWall.vy > 0) {
          nextWall.vy -= 1;
        }
        if (nextWall.w < 32 && nextWall.wy < 0) {
          nextWall.wy += 1;
        }
        if (nextWall.w > 60 && nextWall.wy > 0) {
          nextWall.wy -= 1;
        }
        w.pos.set(100 + nextWallDist, nextWall.y);
        w.width = nextWall.w;
        nextWallDist += 10;
      }
      color("black");
      sy += svy;
      svy *= 0.99;
      if (char("a", sx, sy).isColliding.rect.blue) {
        play("explosion");
        end();
      }
      if (input.isJustPressed) {
        play("laser");
      } else if (input.isJustReleased) {
        play("hit");
      }
      objs = objs.filter((o) => {
        if (o.type === "coin") {
          color("yellow");
          const c = text("o", o.pos).isColliding;
          if (c.char.a) {
            play("powerUp");
            addScore(multiplier, o.pos);
            multiplier++;
            return false;
          }
          if (c.rect.blue) {
            coinY += coinY < 50 ? 10 : -10;
            return false;
          }
        } else {
          color("red");
          if (text("x", o.pos).isColliding.char.a) {
            play("explosion");
            end();
          }
        }
        o.pos.x -= scr;
        if (o.pos.x < -3) {
          if (o.type === "coin" && multiplier > 1) {
            multiplier--;
          }
          return false;
        }
        return true;
      });
      nextObjDist -= scr;
      if (nextObjDist < 0) {
        const w = walls[wrap(nextWallIndex - 1, 0, 11)];
        if (coinCount === 0) {
          objs.push({
            pos: vec(103, rnd(w.pos.y - 10, w.pos.y + 10)),
            type: "spike",
          });
          coinCount = rndi(3, 7);
          nextObjDist = rnd(40, 60) * sqrt(difficulty);
          coinY =
            rnd() < 0.5
              ? rnd(w.pos.y - w.width * 0.36, w.pos.y - w.width * 0.2)
              : rnd(w.pos.y + w.width * 0.36, w.pos.y + w.width * 0.2);
        } else {
          objs.push({
            pos: vec(103, coinY),
            type: "coin",
          });
          coinCount--;
          if (coinCount === 0) {
            nextObjDist = rnd(40, 60) * sqrt(difficulty);
          } else {
            nextObjDist = 7;
          }
        }
      }
    }
    window.update = update;
  },
  intow() {
    title = "IN TOW";

    description = `
    [Tap] Multiple jumps
    `;

    characters = [
      `
     bbbb
    bbblwb
    bbbbyy
      bb
    bbbb
      y y
    `,
      `
     bbbb
    bbblwb
    bbbbyy
    bbbb
     bbb
     y y
    `,
      `


     yy
     yyl
    yyyy
     yy
     y
    `,
      `
     rrr l
    rrrr l
    rrrr l
    rrrr l
    rrrr l
     rrr l
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 50,
    };

    /** @type {{pos: Vector, vy: number, posHistory: Vector[], isJumping: boolean}} */
    let bird;
    /** @type {{index: number, targetIndex: number}[]} */
    let chicks;
    /** @type {{pos: Vector, vy: number}[]} */
    let fallingChicks;
    /** @type {{pos: Vector, width: number, hasChick: boolean}[]} */
    let floors;
    let nextFloorDist;
    /** @type {{pos: Vector, vx: number}[]} */
    let bullets;
    let nextBulletDist;
    let isFalling;

    function update() {
      if (!ticks) {
        bird = { pos: vec(64, 32), vy: 0, posHistory: [], isJumping: true };
        chicks = [];
        fallingChicks = [];
        floors = [
          { pos: vec(70, 70), width: 90, hasChick: false },
          { pos: vec(150, 50), width: 90, hasChick: true },
        ];
        nextFloorDist = 0;
        bullets = [];
        nextBulletDist = 99;
        isFalling = false;
      }
      const scr = sqrt(difficulty);
      if (bird.isJumping) {
        if (chicks.length > 0 && input.isJustPressed) {
          play("jump");
          play("hit");
          bird.vy = -2 * sqrt(difficulty);
          chicks.shift();
          fallingChicks.push({ pos: vec(bird.posHistory[2]), vy: 0 });
        }
        const pp = vec(bird.pos);
        bird.vy += (input.isPressed ? 0.05 : 0.2) * difficulty;
        bird.pos.y += bird.vy;
        const op = vec(bird.pos).sub(pp).div(9);
        color("white");
        times(9, () => {
          pp.add(op);
          box(pp, 6);
        });
      } else {
        if (input.isJustPressed) {
          play("jump");
          bird.vy = -2 * sqrt(difficulty);
          bird.isJumping = true;
        }
      }
      color("black");
      char(bird.vy < 0 ? "b" : "a", bird.pos);
      nextFloorDist -= scr;
      if (nextFloorDist < 0) {
        const width = rnd(40, 80);
        floors.push({
          pos: vec(200 + width / 2, rndi(30, 90)),
          width,
          hasChick: true,
        });
        nextFloorDist += width + rnd(10, 30);
      }
      remove(floors, (f) => {
        f.pos.x -= scr;
        color("light_yellow");
        const c = box(f.pos, f.width, 4).isColliding.rect;
        if (bird.vy > 0 && c.white) {
          bird.pos.y = f.pos.y - 5;
          bird.isJumping = false;
          bird.vy = 0;
        }
        if (f.hasChick) {
          color("black");
          const c = char("c", f.pos.x, f.pos.y - 5).isColliding.char;
          if (c.a || c.b) {
            if (chicks.length < 30) {
              chicks.push({ index: 0, targetIndex: 0 });
            }
            play("select");
            addScore(chicks.length, f.pos.x, f.pos.y - 5);
            f.hasChick = false;
          }
        }
        return f.pos.x < -f.width / 2;
      });
      bird.posHistory.forEach((p) => {
        p.x -= scr;
      });
      bird.posHistory.unshift(vec(bird.pos));
      if (bird.posHistory.length > 99) {
        bird.posHistory.pop();
      }
      color("transparent");
      if (!bird.isJumping) {
        if (!box(bird.pos.x, bird.pos.y + 4, 9, 2).isColliding.rect.light_yellow) {
          bird.isJumping = true;
        }
      }
      nextBulletDist -= scr;
      if (nextBulletDist < 0) {
        bullets.push({ pos: vec(203, rndi(10, 90)), vx: rnd(1, difficulty) * 0.3 });
        nextBulletDist += rnd(50, 80) / sqrt(difficulty);
      }
      color("black");
      remove(bullets, (b) => {
        b.pos.x -= b.vx + scr;
        const c = char("d", b.pos).isColliding.char;
        if (c.a || c.b) {
          play("explosion");
          if (chicks.length > 0) {
            isFalling = true;
            bird.vy = 3 * sqrt(difficulty);
          } else {
            end();
          }
          return true;
        }
        return b.pos.x < -3;
      });
      color("black");
      let isHit = isFalling;
      isFalling = false;
      remove(chicks, (c, i) => {
        c.targetIndex = 3 * (i + 1);
        c.index += (c.targetIndex - c.index) * 0.05;
        const p = bird.posHistory[floor(c.index)];
        const cl = char("c", p).isColliding;
        if (cl.char.d) {
          play("powerUp");
          isHit = true;
        }
        if (isHit) {
          fallingChicks.push({ pos: vec(p), vy: 0 });
          return true;
        }
      });
      remove(fallingChicks, (f) => {
        f.vy += 0.3 * difficulty;
        f.pos.y += f.vy;
        char("c", f.pos, { mirror: { y: -1 } });
        return f.pos.y > 103;
      });
      color("black");
      char(bird.vy < 0 ? "b" : "a", bird.pos);
      if (bird.pos.y > 99) {
        play("explosion");
        end();
      }
    }
    window.update = update;
  },
  jujump() {
    title = "JUJUMP";

    description = `
    [Press] Jump
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
    };

    let p, v;
    let floors;
    let jumpWay;
    let jumpPower;
    let floorAppDist;
    let scr;

    function update() {
      if (!ticks) {
        p = vec(50, 50);
        v = vec();
        floors = [vec(50, 70)];
        jumpWay = jumpPower = floorAppDist = 1;
      }
      p.add(v);
      v.y += input.isPressed ? 0.05 : 0.1;
      score += scr = (p.y < 30 ? (30 - p.y) * 0.1 : 0) + difficulty * 0.1;
      if ((floorAppDist -= scr) < 0) {
        floorAppDist = rnd(99);
        floors.push(vec(rnd(99), -9));
      }
      p.y += scr;
      color("blue");
      floors = floors.filter((f) => {
        f.y += scr;
        box(f, 33, 7);
        return f.y < 99;
      });
      color("transparent");
      for (;;) {
        if (!box(p, 7, 7).isColliding.rect.blue) {
          break;
        }
        p.y--;
        v.set();
        jumpPower = 1;
      }
      color("green");
      box(p, 7, 7);
      if (input.isJustPressed) {
        play("jump");
        v.x = jumpWay *= -1;
        v.y = -3 * jumpPower;
        jumpPower *= 0.7;
      }
      if (p.y > 99) {
        play("explosion");
        end();
      }
    }
    window.update = update;
  },
  jumpon() {
    title = "JUMP ON";

    description = `
    [Tap] Jump on
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
    llllll
    l ll l
    l ll l
    llllll
     l  l
     l  l
      `,
      `
      lll
    ll l l
     llll
      ll
     l  l
     l  l
    `,
      `
      lll
    ll l l
     llll
     l  l
    ll  ll
    `,
      `
     llll
    l ll l
     llll
      ll
     l  l
     l  l
    `,
      `


      ll
     l ll
     llll
      ll
    `,
      `


    llllll


    `,
      `


    ll  ll
      ll

    `,
      `


    l    l
     l  l
      ll
    `,
      `

      ll
    ll  ll


    `,
      `
      ll
     l  l
    l    l


    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 1,
    };

    /**
     * @type {{
     * pos: Vector, hole:any, nextDotsDist: number,
     * state: "up" | "down" | "walk" | "jumpTo" | "jumpFrom"
     * }[]}
     * */
    let enemies;
    let groupEnemyCount;
    let nextGroupTicks;
    let nextEnemyTicks;
    /** @type {{x: number, animTicks: number}[]} */
    let holes;
    let nextHoleDist;
    /**
     * @type {{
     * pos: Vector, hole:any,
     * state: "up" | "down" | "walk" | "jumpTo" | "jumpFrom"
     * }}
     * */
    let player;
    /** @type {{pos: Vector}[]} */
    let dots;
    let multiplier;

    function update() {
      if (!ticks) {
        enemies = [];
        groupEnemyCount = 0;
        nextGroupTicks = 0;
        nextEnemyTicks = 0;
        holes = [
          { x: 30, animTicks: 99 },
          { x: 60, animTicks: 99 },
        ];
        nextHoleDist = 0;
        player = { pos: vec(5, 87), hole: undefined, state: "walk" };
        dots = [];
        multiplier = 1;
      }
      color("light_yellow");
      rect(0, 90, 100, 10);
      times(5, (i) => {
        rect(0, 90 - (i + 1) * 12, 100, 3);
      });
      color("light_purple");
      rect(0, 10, 100, 10);
      let scr = difficulty * 0.03;
      if (player.pos.x > 15) {
        scr += (player.pos.x - 15) * 0.1;
      }
      nextHoleDist -= scr;
      if (nextHoleDist < 0) {
        holes.push({ x: 104, animTicks: 99 });
        nextHoleDist += rnd(30, 45);
      }
      remove(holes, (h) => {
        h.x -= scr;
        color("white");
        box(h.x, 60, 8, 80);
        color("black");
        h.animTicks += difficulty;
        const ai =
          h.animTicks < 21 ? [1, 2, 1, 0, 3, 4, 3][floor(h.animTicks / 3)] : 0;
        char(addWithCharCode("h", ai), h.x, 90);
        return h.x < -4;
      });
      nextGroupTicks--;
      if (nextGroupTicks < 0) {
        nextEnemyTicks = 0;
        groupEnemyCount = rndi(1, 1 + round(sqrt(difficulty) * 2));
        nextGroupTicks = (groupEnemyCount * 8 + rnd(100, 110)) / difficulty;
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        enemies.push({
          pos: vec(103, 87 - rndi(6) * 12),
          hole: undefined,
          state: "walk",
          nextDotsDist: rnd(6),
        });
        groupEnemyCount--;
        if (groupEnemyCount === 0) {
          nextEnemyTicks = 9999;
        } else {
          nextEnemyTicks = rnd(8, 10) / difficulty;
        }
      }
      color("red");
      remove(enemies, (e) => {
        if (e.state === "walk") {
          e.pos.x += -difficulty - scr;
          holes.forEach((h) => {
            const o = e.pos.x - h.x;
            if (o < 8 && o > 0) {
              play("laser");
              e.state = "jumpTo";
              e.hole = h;
            }
          });
          char("e", e.pos, { mirror: { x: -1 } });
        } else if (e.state === "jumpTo") {
          e.pos.x += -difficulty - scr;
          const o = e.pos.x - e.hole.x;
          e.pos.y += o < 4 ? 1 : -1;
          if (o <= 0) {
            e.state = "down";
          }
          char("d", e.pos, { mirror: { x: -1 } });
        } else if (e.state === "down") {
          e.pos.x = e.hole.x;
          e.pos.y += difficulty;
          if (e.pos.y > 90) {
            play("hit");
            e.state = "up";
            e.hole.animTicks = 0;
          }
          char("f", e.pos);
        } else if (e.state === "up") {
          e.pos.x = e.hole.x;
          e.pos.y -= difficulty;
          if (e.pos.y < 23) {
            e.state = "down";
          }
          const o = e.pos.y - player.pos.y;
          if (o < 1 && o > -9) {
            e.state = "jumpFrom";
            e.pos.y = ceil((e.pos.y - 90) / 12) * 12 + 87;
          }
          char("f", e.pos);
        } else if (e.state === "jumpFrom") {
          e.pos.x += -difficulty - scr;
          const o = e.hole.x - e.pos.x;
          e.pos.y += o < 4 ? -1 : 1;
          if (o >= 8) {
            play("laser");
            e.state = "walk";
            e.pos.y = round((e.pos.y - 90) / 12) * 12 + 87;
            multiplier = 1;
          }
          char("d", e.pos, { mirror: { x: -1 } });
        }
        if (e.state === "walk") {
          e.nextDotsDist -= difficulty;
          if (e.nextDotsDist < 0) {
            dots.push({ pos: vec(e.pos) });
            e.nextDotsDist += 6;
          }
        }
        return e.pos.x < -3;
      });
      color("black");
      if (player.state === "walk") {
        player.pos.x += difficulty - scr;
        holes.forEach((h) => {
          const o = h.x - player.pos.x;
          if (o < 8 && o > 0) {
            play("jump");
            player.state = "jumpTo";
            player.hole = h;
          }
        });
        const c = char(addWithCharCode("a", floor(ticks / 10) % 2), player.pos)
          .isColliding.char;
        if (c.e) {
          play("explosion");
          end();
        }
      } else if (player.state === "jumpTo") {
        player.pos.x += difficulty - scr;
        const o = player.hole.x - player.pos.x;
        player.pos.y += o < 4 ? 1 : -1;
        if (o <= 0) {
          player.state = "down";
        }
        char("a", player.pos);
      } else if (player.state === "down") {
        player.pos.x = player.hole.x;
        player.pos.y += difficulty;
        if (player.pos.y > 90) {
          play("powerUp");
          player.state = "up";
          player.hole.animTicks = 0;
        }
        char("c", player.pos);
      } else if (player.state === "up") {
        player.pos.x = player.hole.x;
        player.pos.y -= difficulty;
        if (player.pos.y < 23) {
          player.state = "down";
        }
        if (input.isPressed) {
          play("jump");
          player.state = "jumpFrom";
          player.pos.y = ceil((player.pos.y - 90) / 12) * 12 + 87;
        }
        char("c", player.pos);
      } else if (player.state === "jumpFrom") {
        player.pos.x += difficulty - scr;
        const o = player.pos.x - player.hole.x;
        player.pos.y += o < 4 ? -1 : 1;
        if (o >= 8) {
          player.state = "walk";
          player.pos.y = round((player.pos.y - 90) / 12) * 12 + 87;
        }
        char("a", player.pos);
      }
      if (player.pos.x < 0) {
        play("explosion");
        end();
      }
      color("yellow");
      remove(dots, (d) => {
        d.pos.x -= scr;
        const c = char("g", d.pos).isColliding.char;
        if (c.a || c.b) {
          play("coin");
          addScore(multiplier, d.pos);
          multiplier++;
          return true;
        }
        return d.pos.x < -3;
      });
    }
    window.update = update;
  },
  lightdark() {
    title = "LIGHT DARK";

    description = `
    [Tap] Jump
    [Hold] Fly
    `;

    characters = [
      `
        ll
       l
      l
      ll
     l  l
    l    l
    `,
      `
      ll
      l
      l
      ll
      ll
     l  l
    `,
      `
      ll
      ll
     llll
     llll
    llllll
    llllll
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 6,
    };

    /** @type {{x: number, type: "spike" | "coin", side: "light" | "dark" }[]} */
    let objs;
    let objDists;
    let objTypes;
    let pos;
    let vel;
    let state;
    let side;
    let multiplier;
    let scx;

    function update() {
      if (!ticks) {
        objs = [];
        for (let i = 0; i < 10; i++) {
          objs.push({
            x: i < 5 ? 25 + i * 9 : 99 + i * 9,
            type: "coin",
            side: i < 5 ? "light" : "dark",
          });
        }
        objDists = [200, 300];
        objTypes = ["coin", "spike"];
        pos = vec(9, 0);
        side = "light";
        vel = vec(2);
        state = "ground";
        multiplier = 1;
        scx = 0;
      }
      const scr = vel.x * difficulty;
      color("light_black");
      rect(0, 50, 200, 50);
      if (state === "ground") {
        if (input.isJustPressed) {
          side = side === "light" ? "dark" : "light";
          play(side === "light" ? "jump" : "laser");
          vel.y = 3 * sqrt(difficulty);
          pos.y = 7;
          state = "jump";
          scx = 0;
        }
      } else {
        if (input.isJustPressed) {
          play("hit");
          side = side === "light" ? "dark" : "light";
        }
        vel.y -= (input.isPressed ? 0.1 : 0.5) * difficulty;
        pos.y += vel.y;
        if (pos.y < 0) {
          pos.y = 0;
          state = "ground";
        }
      }
      const y = side === "light" ? 47 - pos.y : 53 + pos.y;
      color(side === "light" ? "black" : "white");
      const ch =
        state === "jump"
          ? "b"
          : addWithCharCode("a", floor((ticks * difficulty) / 10) % 2);
      const c = char(ch, pos.x, y, side === "light" ? {} : { mirror: { y: -1 } })
        .isColliding;
      objs = objs.filter((o) => {
        const y = o.side === "light" ? 46 : 54;
        color(o.side === "light" ? "black" : "white");
        let c;
        if (o.type === "spike") {
          c = char("c", o.x, y, o.side === "light" ? {} : { mirror: { y: -1 } })
            .isColliding;
        } else {
          c = text("o", o.x, y, o.side === "light" ? {} : { mirror: { y: -1 } })
            .isColliding;
        }
        if (c.char.a || c.char.b) {
          if (o.type === "spike") {
            play("explosion");
            end();
          } else {
            play(o.side === "light" ? "coin" : "select");
            addScore(multiplier, o.x + scx * 7, y);
            multiplier++;
            scx++;
            return false;
          }
        }
        o.x -= scr;
        if (o.x < -3) {
          if (o.type === "coin" && multiplier > 1) {
            multiplier--;
          }
          return false;
        }
        return true;
      });
      for (let i = 0; i < 2; i++) {
        objDists[i] -= scr;
        const side = i === 0 ? "light" : "dark";
        const o = objTypes[i] === "coin" ? 9 : 6;
        const c = objTypes[i] === "coin" ? rndi(4, 8) : rndi(5, 15);
        if (objDists[i] < 0) {
          for (let j = 0; j < c; j++) {
            objs.push({ x: 200 + j * o, type: objTypes[i], side });
          }
          objDists[i] = c * o + rnd(40, 120);
          objTypes[i] = objTypes[i] === "coin" ? "spike" : "coin";
        }
      }
    }
    window.update = update;
  },
  mfield() {
    title = "M FIELD";

    description = `
    [Tap]
     Jump / Double jump
    [Hold]
     Speed up
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
      lll
    ll l l
     llll
     l  l
    ll  ll
    `,
      `
      lll
    ll l l
     llll
      ll
     l  l
     l  l
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{x: number, ticks: number, isBlinking: boolean}[]} */
    let mines;
    let nextMineDist;
    /** @type {{x: number, ticks: number}[]} */
    let explosions;
    /** @type {{x: number, vx: number}[]} */
    let enemies;
    let nextEnemyDist;
    /** @type {{pos: Vector, vel: Vector, jumpCount: number}} */
    let player;
    let gx;
    let multiplier;

    function update() {
      if (!ticks) {
        mines = [];
        nextMineDist = 0;
        explosions = [];
        enemies = [];
        nextEnemyDist = 0;
        player = { pos: vec(80, 87), vel: vec(), jumpCount: 0 };
        gx = 0;
        multiplier = 1;
      }
      const scr =
        player.pos.x > 99 ? (player.pos.x - 99) * 0.1 * sqrt(difficulty) : 0;
      color("light_black");
      rect(0, 90, 200, 10);
      gx = wrap(gx - scr, 0, 200);
      color("white");
      rect(gx, 90, 2, 10);
      color("red");
      remove(explosions, (e) => {
        e.x -= scr;
        e.ticks += sqrt(difficulty);
        box(e.x, 86, sin(e.ticks * 0.1) * 50, 8);
        return e.ticks > PI / 0.1;
      });
      nextEnemyDist -= scr;
      if (nextEnemyDist < 0) {
        if (rnd() < 0.7) {
          enemies.push({ x: 203, vx: -rnd(1, 2) * sqrt(difficulty) * 0.4 });
        } else {
          enemies.push({ x: -3, vx: rnd(1.5, 2) * sqrt(difficulty) * 0.4 });
        }
        nextEnemyDist += rnd(20, 30);
      }
      color("purple");
      remove(enemies, (e) => {
        e.x += e.vx - scr;
        if (
          player.jumpCount === 0 &&
          ((e.x < player.pos.x - 20 && e.vx < 0) ||
            (e.x > player.pos.x + 20 && e.vx > 0))
        ) {
          e.vx *= -1;
        }
        if (
          char(addWithCharCode("c", floor(ticks / 20) % 2), e.x, 87, {
            mirror: { x: e.vx > 0 ? 1 : -1 },
          }).isColliding.rect.red
        ) {
          play("powerUp");
          addScore(multiplier, e.x, 87);
          particle(e.x, 87);
          if (multiplier < 64) {
            multiplier *= 2;
          }
          return true;
        }
        return e.x < -9;
      });
      player.vel.x +=
        ((input.isPressed ? 1 : 0.3) * sqrt(difficulty) - player.vel.x) * 0.1;
      if (player.jumpCount > 0) {
        player.vel.y += (input.isPressed ? 0.05 : 0.1) * difficulty;
        if (player.pos.y > 87) {
          player.pos.y = 87;
          player.vel.y = 0;
          player.jumpCount = 0;
        }
      }
      if (player.jumpCount < 2 && input.isJustPressed) {
        play("jump");
        player.vel.y = -2 * sqrt(difficulty);
        player.pos.y -= 6;
        player.jumpCount++;
      }
      player.pos.add(player.vel);
      player.pos.x -= scr;
      color("black");
      const c = char(
        player.jumpCount > 0 || ticks % 30 > 15 ? "a" : "b",
        player.pos
      ).isColliding;
      if (c.rect.red) {
        play("lucky");
        end();
      }
      if (c.char.c || c.char.d) {
        if (player.vel.y > 0) {
          play("jump");
          player.vel.y *= -0.8;
          player.pos.y = 80;
        } else {
          play("lucky");
          end();
        }
      }
      nextMineDist -= scr;
      if (nextMineDist < 0) {
        mines.push({ x: 203, ticks: 0, isBlinking: false });
        nextMineDist = rnd() < 0.6 ? rnd(9, 20) : rnd(50, 80);
      }
      remove(mines, (m) => {
        m.x -= scr;
        let y = m.ticks > 0 ? 89 : 91;
        color("purple");
        if (m.ticks > 0) {
          m.ticks += sqrt(difficulty);
          if (m.ticks > 59) {
            explode(m.x);
            return true;
          } else if (m.ticks % 30 > 15) {
            if (!m.isBlinking) {
              play("laser");
            }
            m.isBlinking = true;
          } else {
            color("transparent");
            m.isBlinking = false;
          }
        }
        const c = box(m.x, y, 6, 3).isColliding;
        if (c.rect.red) {
          explode(m.x);
          return true;
        } else if (m.ticks === 0 && (c.char.a || c.char.b)) {
          play("hit");
          multiplier = 1;
          m.ticks = 1;
        }
        return m.x < -3;
      });

      function explode(x) {
        play("explosion");
        explosions.push({ x: x, ticks: 0 });
        color("red");
        particle(x, 89, 9, 2, -PI / 2, PI / 2);
      }
    }
    window.update = update;
  },
  mirrorfloor() {
    title = "MIRROR FLOOR";

    description = `
    [Tap]  Jump
    [Hold] Speed up
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
     `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
     `,
      `
     llll
    ll lll
    ll lll
    ll lll
    ll lll
     llll
     `,
    ];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 5,
    };

    /** @type {{pos: Vector, width: number}[]} */
    let floors;
    let nextFloorDist;
    /** @type {Vector[]} */
    let coins;
    /**
     * @type {{
     * y: number, my: number, vy: number, speed: number,
     * side: 1 | -1, state: "run" | "jump"
     * }} */
    let player;
    let multiplier = 1;
    const playerX = 9;

    function update() {
      if (!ticks) {
        floors = [{ pos: vec(10, 50), width: 80 }];
        nextFloorDist = 0;
        coins = [vec(60, 47)];
        player = { y: 10, my: 0, vy: 0, speed: 1, side: 1, state: "jump" };
        multiplier = 1;
      }
      const scr = difficulty * 0.5 * player.speed;
      if (player.state === "run") {
        if (input.isJustPressed) {
          play("powerUp");
          player.vy = -1.5 * sqrt(difficulty) * player.side;
          player.state = "jump";
        }
      }
      if (player.state === "jump") {
        player.vy += 0.07 * difficulty * player.side;
        player.y += player.vy;
      }
      if (input.isPressed) {
        player.speed += (2 - player.speed) * 0.05;
      } else {
        player.speed += (1 - player.speed) * 0.2;
      }
      if (
        (player.y < 0 && player.side === -1) ||
        (player.y > 99 && player.side === 1)
      ) {
        play("lucky");
        end();
      }
      color("black");
      char(addWithCharCode("a", floor(ticks / 15) % 2), playerX, player.y, {
        mirror: { y: player.side },
      });
      nextFloorDist -= scr;
      if (nextFloorDist < 0) {
        const f = { pos: vec(100, rnd(10, 90)), width: rnd(45, 75) };
        floors.push(f);
        let cx = rnd(20, 25);
        while (cx < f.width - 20) {
          coins.push(vec(100 + cx, f.pos.y - 3));
          cx += rnd(15, 30);
        }
        nextFloorDist += f.width + rnd(10, 20);
      }
      let isOnFloor = false;
      remove(floors, (f) => {
        f.pos.x -= scr;
        color(player.side === 1 ? "cyan" : "light_cyan");
        const c1 = rect(f.pos, f.width, 1).isColliding.char;
        color(player.side === -1 ? "cyan" : "light_cyan");
        const c2 = rect(f.pos.x, f.pos.y + 1, f.width, 1).isColliding.char;
        if ((c1.a || c1.b || c2.a || c2.b) && player.vy * player.side > 0) {
          play("laser");
          player.state = "run";
          player.y = f.pos.y + (player.side === 1 ? -3 : 5);
        }
        if (f.pos.x - 3 < playerX && playerX < f.pos.x + f.width + 3) {
          player.my = f.pos.y - (player.y - f.pos.y) + 2;
          color("light_black");
          char(addWithCharCode("a", floor(ticks / 15) % 2), playerX, player.my, {
            // @ts-ignore
            mirror: { y: -player.side },
          });
          isOnFloor = true;
        }
        return f.pos.x < -f.width;
      });
      if (!isOnFloor) {
        player.state = "jump";
      }
      remove(coins, (c) => {
        c.x -= scr;
        color(player.side === 1 ? "yellow" : "light_yellow");
        const cl = char("c", c).isColliding.char;
        color(player.side === 1 ? "light_yellow" : "yellow");
        char("c", c.x, c.y + 8);
        if (cl.a || cl.b) {
          play("coin");
          addScore(multiplier, c);
          multiplier++;
          player.side *= -1;
          player.vy *= -1;
          player.y = player.my;
          return true;
        }
        if (c.x < -3) {
          if (multiplier > 1) {
            multiplier--;
          }
          return true;
        }
      });
    }
    window.update = update;
  },
  monjum() {
    title = "MONJUM";

    description = `
       [Hold] Back
    [Release] Jump
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
      lll
    ll l l
     llll
     l  l
    ll  ll
    `,
      `
      lll
    ll l l
     llll
      ll
     l  l
     l  l
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
    };

    const hole = 1,
      mon = 2,
      coin = 4;
    let floors, mons, coins, flt, mnt, cnt;
    let p, v, jump, fall, item;

    function update() {
      if (ticks === 0) {
        floors = [
          {
            x: 0,
            w: 99,
          },
        ];
        mons = [];
        coins = [];
        flt = mnt = cnt = 0;
        p = vec(50, 87);
        v = vec();
        jump = fall = false;
      }
      color("black");
      char(addWithCharCode("a", Math.floor(ticks / 30) % 2), p);
      const fvy = difficulty * 0.5;
      flt -= fvy;
      if (flt < 0) {
        const w = rndi(50, 90);
        floors.push({
          x: 110,
          w,
        });
        flt += 10 + w;
      }
      color("black");
      floors = floors.filter((f) => {
        f.x -= fvy;
        rect(f.x, 90, f.w, 9);
        return f.x + f.w > 0;
      });
      mnt -= difficulty;
      if (mnt < 0) {
        mons.push({ p: vec(99, 87), v: vec(-difficulty * 0.75, 0), jump: false });
        mnt += rnd(200, 300);
      }
      mons = mons.filter((m) => {
        m.p.add(m.v);
        if (m.jump) {
          m.v.y += difficulty * 0.09;
          if (m.p.y > 87) {
            m.p.y = 87;
            m.v.y = 0;
            m.jump = false;
          }
        } else {
          color("transparent");
          if (!box(m.p.x - 4, m.p.y + 6, 6, 6).isColliding.rect.black) {
            m.jump = true;
            m.v.y = -1.4 * sqrt(difficulty);
          }
        }
        color("purple");
        const cl = char(addWithCharCode("c", Math.floor(ticks / 30) % 2), m.p, {
          mirror: { x: -1 },
        }).isColliding.char;
        if (cl.a || cl.b) {
          play("explosion");
          end();
        }
        return m.p.x > -3;
      });
      cnt -= difficulty;
      if (cnt < 0) {
        coins.push({ p: vec(99, 60) });
        cnt += rnd(50, 100);
      }
      color("yellow");
      coins = coins.filter((c) => {
        c.p.x -= difficulty;
        const cl = text("$", c.p).isColliding.char;
        if (cl.a || cl.b) {
          play("laser");
          item |= coin;
          return false;
        }
        return c.p.x > -3;
      });
      color("transparent");
      const c = box(p.x, p.y, 6, 50).isColliding.char;
      if (c.c || c.d) {
        item |= mon;
      }
      const hasHole = !box(p.x, 93, 6, 6).isColliding.rect.black;
      if (hasHole) {
        item |= hole;
      }
      if (fall) {
        v.y += 0.14 * difficulty;
        if (p.y > 99) {
          play("explosion");
          end();
        }
      } else if (jump) {
        v.y += 0.12 * difficulty;
        if (p.y > 87) {
          p.y = 87;
          v.y = 0;
          if (hasHole) {
            fall = true;
          } else {
            jump = false;
            function bitCount(n) {
              n = n - ((n >> 1) & 0x55555555);
              n = (n & 0x33333333) + ((n >> 2) & 0x33333333);
              return (((n + (n >> 4)) & 0xf0f0f0f) * 0x1010101) >> 24;
            }
            const bc = bitCount(item);
            const sc = [0, 1, 5, 20][bc];
            if (sc > 0) {
              play("coin");
              addScore(sc, p);
            }
          }
        }
      } else {
        if (hasHole) {
          fall = true;
        }
        if (input.isPressed) {
          v.x = -0.5 * difficulty;
        } else {
          v.x = 0;
          p.x += (50 - p.x) * 0.02;
        }
        if (input.isJustReleased && ticks > 5) {
          play("jump");
          v.y = -2.5 * sqrt(difficulty);
          jump = true;
          item = 0;
        }
      }
      p.add(v);
      p.x = clamp(p.x, 0, 50);
    }
    window.update = update;
  },
  nsclimb() {
    title = "NS CLIMB";

    description = `
    [Tap] Reverse
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 4,
    };

    /** @type {{pos: Vector, type: "N" | "S" | "", wallIndex: number}[]} */
    let magnets;
    /**
     * @type {{
     * type: "N" | "S" | "", prevType: "N" | "S", count: number,
     * x: number, vx: number
     * }[]}
     */
    let walls;
    let pos;
    let vel;
    let type;

    function update() {
      if (!ticks) {
        magnets = times(22, (i) => {
          return {
            pos: vec(i % 2 === 0 ? 20 : 80, (i / 2) * 10 - 5),
            type: i < 10 ? "S" : "",
            wallIndex: i % 2,
          };
        });
        walls = [
          { type: "", prevType: "S", count: rndi(2, 4), x: 20, vx: 0 },
          { type: "", prevType: "S", count: rndi(2, 4), x: 80, vx: 0 },
        ];
        pos = vec(50, 90);
        vel = vec(0, -1);
        type = "N";
      }
      if (input.isJustPressed) {
        type = type === "N" ? "S" : "N";
        play(type === "N" ? "laser" : "select");
      }
      pos.add(vel);
      vel.x *= 0.98;
      vel.y += 0.001 * difficulty;
      let scr = 0;
      if (pos.y < 70) {
        scr = (70 - pos.y) * 0.1;
      }
      if (pos.y > 99) {
        play("explosion");
        end();
      }
      pos.y += scr;
      addScore(scr);
      color(type === "N" ? "red" : "blue");
      box(pos, 7, 7);
      color("white");
      text(type, pos.x - 1, pos.y - 1);
      magnets.forEach((m) => {
        m.pos.y += scr;
        if (m.type !== "") {
          const d = pos.distanceTo(m.pos);
          const a = pos.angleTo(m.pos);
          vel.addWithAngle(a, (difficulty / d / d) * (m.type === type ? -1 : 1));
        }
        color(m.type === "" ? "light_black" : m.type === "N" ? "red" : "blue");
        const c = box(m.pos, 9, 9).isColliding.rect;
        if (c.blue || c.red) {
          play("hit");
          pos.x = m.pos.x + (m.wallIndex === 0 ? 10 : -10);
          if (
            (m.wallIndex === 0 && vel.x < 0) ||
            (m.wallIndex === 1 && vel.x > 0)
          ) {
            vel.x *= -0.7;
          }
        }
        color("white");
        text(m.type, m.pos.x - 1, m.pos.y - 1);
        if (m.pos.y > 105) {
          m.pos.y -= 110;
          const w = walls[m.wallIndex];
          w.x += w.vx;
          m.pos.x = w.x;
          w.vx += rnds(0.1);
          if (m.wallIndex === 0) {
            if ((w.x < 10 && w.vx < 0) || (w.x > 40 && w.vx > 0)) {
              w.vx *= -0.5;
            }
          } else {
            if ((w.x < 60 && w.vx < 0) || (w.x > 90 && w.vx > 0)) {
              w.vx *= -0.5;
            }
          }
          w.count--;
          if (w.count < 0) {
            if (w.type === "") {
              w.type = w.prevType === "N" ? "S" : "N";
              w.prevType = w.type;
              w.count = rndi(3, 9);
            } else {
              w.type = "";
              w.count = rndi(2, 4);
            }
          }
          m.type = w.type;
        }
      });
    }
    window.update = update;
  },
  portalj() {
    title = "PORTAL J";

    description = `
    [Tap] Portal jump
    `;

    characters = [];

    options = {
      viewSize: { x: 200, y: 50 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 6,
    };

    let playerX;
    let portalTicks;
    let fallTicks;
    let portalX;
    /** @type {{x: number, vx: number, width: number}[]} */
    let floors;
    let backX;
    let nextFloorDist;
    /** @type {{x: number}[]} */
    let golds;
    let nextGoldDist;
    let multiplier;
    let nextScore;

    function update() {
      if (!ticks) {
        playerX = 30;
        portalTicks = 0;
        fallTicks = 0;
        portalX = 36;
        backX = 0;
        floors = [
          { x: 0, vx: 0, width: 100 },
          { x: 110, vx: 0, width: 80 },
        ];
        nextFloorDist = 0;
        golds = [];
        nextGoldDist = 30;
        multiplier = 1;
        nextScore = 0;
      }
      const scrX = (playerX > 30 ? (playerX - 30) * 0.1 : 0) + difficulty * 0.1;
      color("light_black");
      backX = wrap(backX - scrX, 0, 200);
      times(2, (i) => {
        rect(wrap(backX + i * 50, 0, 200), 0, 1, 50);
      });
      nextFloorDist -= scrX;
      if (nextFloorDist < 0) {
        const itv = rnd(50, 99);
        const fr = rnd(0.4, 0.7);
        const vx = rnd() > 1 / difficulty ? rnds(1, difficulty) * 0.25 : 0;
        floors.push({
          x: 200 + nextFloorDist + itv * rnd(1 - fr),
          vx,
          width: itv * fr,
        });
        nextFloorDist += itv;
      }
      color("green");
      remove(floors, (f) => {
        f.x += f.vx - scrX;
        floors.forEach((af) => {
          if (af.x >= f.x) {
            return;
          }
          if (af.x + af.width >= f.x) {
            f.vx *= -1;
            af.vx *= -1;
            f.x += f.vx * 2;
          }
        });
        rect(f.x, 40, f.width, 8);
        return f.x + f.width < 0;
      });
      playerX -= scrX;
      portalX -= scrX;
      let py = 39;
      if (fallTicks > 0) {
        fallTicks += difficulty * 0.2;
        py += fallTicks;
      }
      if (portalTicks > 0) {
        portalTicks += difficulty;
        if (portalTicks < 5) {
          py += portalTicks;
        } else {
          if (playerX < portalX) {
            play("laser");
            nextScore = portalX - playerX;
            nextScore = ceil(nextScore * sqrt(nextScore) * 0.1 * multiplier);
            playerX = portalX;
          }
          py = 42 - (portalTicks - 5);
          if (py < 39) {
            play("powerUp");
            addScore(nextScore, playerX, 36);
            py = 39;
            portalTicks = 0;
          }
        }
      } else {
        portalX += difficulty * 2;
        if (portalX > 200) {
          portalX = playerX + 6;
        }
        if (input.isJustPressed) {
          play("hit");
          portalTicks = 1;
        }
      }
      color("red");
      const c = box(playerX, py, 5).isColliding.rect;
      color("purple");
      box(portalX, 43, 7, 5);
      if (portalTicks > 0 && portalTicks < 5) {
        box(playerX, 43 + fallTicks, 7, 5);
      }
      if (portalTicks === 0) {
        if (c.green) {
          fallTicks = 0;
        } else if (fallTicks === 0) {
          fallTicks = 1;
        }
      }
      if (py > 52 || playerX < 0) {
        play("explosion");
        end();
      }
      nextGoldDist -= scrX;
      if (nextGoldDist < 0) {
        golds.push({ x: 203 });
        nextGoldDist += rnd(99, 120);
      }
      color("yellow");
      remove(golds, (g) => {
        g.x -= scrX;
        if (text("$", g.x, 36).isColliding.rect.red) {
          play("coin");
          multiplier++;
          return true;
        }
        return g.x < -3;
      });
      color("black");
      text(`x${multiplier}`, 3, 9);
    }
    window.update = update;
  },
  rollnrope() {
    title = "ROLLNROPE";

    description = `
    [Tap] Jump / Run
    `;

    characters = [
      `
      llll
      llll
      llll
      ll
    llllll
    llllll
    `,
      `
     lll
      lll
       ll
      ll
      ll
     ll
    `,
      `
      lll
      l ll
     ll ll
     ll ll
    ll  ll
    ll ll
    `,
    ];

    options = {
      theme: "shape",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 9,
    };

    /** @type { { x: number, angle: number, radius: number, size: number, speed: number, count: number } } */
    let rope;
    /** @type { { pos: Vector, vy: number, mode: "stop" | "run" | "stand" | "jump",  } } */
    let player;

    function update() {
      if (!ticks) {
        rope = undefined;
        player = { pos: vec(5, 84), vy: 0, mode: "stop" };
      }
      if (!rope) {
        rope = {
          x: 150,
          angle: rnd(PI * 2),
          radius: rnd(30, 45),
          size: rnd(5, 10),
          speed: rnd(1, 2) * difficulty,
          count: !ticks ? 2 : rndi(2, 6),
        };
        if (rnd() < 0.2) {
          rope.speed *= -1;
        }
      }
      rect(0, 90, 99, 9);
      rope.x -= (rope.x - 50) * 0.1;
      const pa = wrap(rope.angle - PI / 2, -PI, PI);
      rope.angle += rope.speed * 0.05;
      const a = wrap(rope.angle - PI / 2, -PI, PI);
      const ry = 91 - rope.size / 2 - rope.radius + sin(rope.angle) * rope.radius;
      box(rope.x + cos(rope.angle) * rope.radius, ry, rope.size, rope.size);
      text(`${rope.count}`, 50, 10);
      if (pa * a < 0 && abs(a) < PI / 2) {
        if (player.mode === "jump") {
          play("powerUp");
          rope.count--;
          let s = 85 - rope.size - player.pos.y;
          if (s < 0) {
            s = 1;
          }
          s = floor(100 / s);
          addScore(s, player.pos);
          if (rope.count === 0) {
            play("coin");
            rope = undefined;
            player.mode = "stop";
          }
        } else {
          play("hit");
        }
      }
      if (player.mode === "stop") {
        player.pos.x += (5 - player.pos.x) * 0.1;
        if (player.pos.y === 84 && input.isJustPressed) {
          play("select");
          player.mode = "run";
        }
      }
      if (player.mode === "run") {
        player.pos.x += difficulty * 2;
        if (player.pos.x > 50) {
          player.pos.x = 50;
          player.mode = "stand";
        }
      }
      if (player.mode === "stand") {
        if (input.isPressed) {
          play("jump");
          player.vy = -3;
          player.mode = "jump";
        }
      }
      if (player.mode === "jump" || player.mode === "stop") {
        player.vy += (input.isPressed ? 0.1 : 0.2) * sqrt(difficulty);
        player.pos.y += player.vy;
        if (player.pos.y > 84) {
          player.pos.y = 84;
          if (player.mode === "jump") {
            player.mode = "stand";
          }
        }
      }
      const c1 = char("a", player.pos.x, player.pos.y - 3).isColliding.rect.black;
      const c2 = char(
        player.mode === "jump" || player.mode === "run" ? "c" : "b",
        player.pos.x,
        player.pos.y + 3
      ).isColliding.rect.black;
      if (c1 || c2) {
        play("explosion");
        end();
      }
    }
    window.update = update;
  },
  rwheel() {
    title = "R WHEEL";

    description = `
    [Tap]
     Multiple jumps
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
     llll
      ll

     llll

    llllll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 5,
    };

    /** @type {{height: number, isHit: boolean}[]} */
    let spikes;
    let angleOfs;
    /** @type {{angle: number, radius: number}[]} */
    let bonuses;
    /** @type {{y: number, vy: number}} */
    let player;
    /** @type {{pos: Vector, width: number, isSpike: boolean}[]} */
    let bars;
    let multiplier;
    let validSpikeCount;
    const wheelRadius = 40;
    const spikeCount = 32;

    function update() {
      if (!ticks) {
        spikes = times(spikeCount, () => {
          return { height: 0, isHit: false };
        });
        angleOfs = 0;
        bonuses = [];
        player = { y: 0, vy: 0 };
        bars = [];
        multiplier = 1;
        validSpikeCount = 0;
      }
      const sd = sqrt(difficulty);
      if (input.isJustPressed) {
        play("jump");
        player.vy = -2 * sd;
        spikes.forEach((s) => {
          s.isHit = false;
        });
        if (player.y === 0) {
          player.y += player.vy;
          multiplier = 0;
          addBonus();
        }
      }
      if (player.y < 0) {
        const pvy = player.vy;
        player.vy += (input.isPressed ? 1 : 3) * 0.03 * difficulty;
        player.vy *= 0.98;
        if (player.y < -wheelRadius * 2 + 6 && player.vy < 0) {
          player.vy *= -0.5;
        }
        if (pvy * player.vy <= 0) {
          play("laser");
          bars.push({
            pos: vec(50, 50 + wheelRadius + player.y),
            width: 0,
            isSpike: true,
          });
        }
        player.y += player.vy;
        if (player.y > 0) {
          player.y = player.vy = 0;
        }
      }
      color("black");
      char(
        player.y > 0 ? "a" : addWithCharCode("a", floor(ticks / 10) % 2),
        50,
        50 + wheelRadius + player.y - 3
      );
      const va = 0.03 * sd;
      color("yellow");
      remove(bonuses, (b) => {
        const p = vec(50, 50).addWithAngle(b.angle, b.radius);
        b.angle += va;
        const c = char("c", p).isColliding.char;
        if (c.a || c.b) {
          play("coin");
          bars.push({
            pos: vec(50, 50 + wheelRadius + player.y),
            width: 0,
            isSpike: false,
          });
          return true;
        }
      });
      remove(bars, (b) => {
        if (b.isSpike) {
          b.width += sd;
          b.pos.y += sd * 3;
          color("purple");
        } else {
          b.width += sd * 2;
          b.pos.y += sd * 2;
          color("yellow");
        }
        box(b.pos, b.width, 3);
        return b.pos.y > 103;
      });
      angleOfs += va;
      color("black");
      arc(50, 50, wheelRadius + 3, 3, angleOfs, angleOfs + PI * 2);
      let a = angleOfs;
      validSpikeCount = 0;
      spikes.forEach((s) => {
        color(s.height > 0 ? "red" : "transparent");
        const p = vec(50, 50).addWithAngle(a, wheelRadius * (1 - s.height * 0.1));
        const bp = vec(50, 50).addWithAngle(a, wheelRadius);
        const l = 0.05 + s.height * 0.1;
        let c = line(
          p,
          vec(bp).addWithAngle(a - PI / 2, 50 / spikeCount)
        ).isColliding;
        c = {
          ...c,
          ...line(p, vec(bp).addWithAngle(a + PI / 2, 50 / spikeCount)).isColliding,
        };
        if (!s.isHit && c.rect.purple) {
          play("hit");
          s.height++;
          s.isHit = true;
        }
        if (s.height > 0) {
          if (c.rect.yellow) {
            play("select");
            multiplier += s.height;
            addScore(multiplier, p);
            s.height = 0;
          } else if (c.char.a || c.char.b) {
            play("explosion");
            end();
          }
        }
        a += (PI * 2) / spikeCount;
        if (s.height > 0) {
          validSpikeCount++;
        }
      });
      if (validSpikeCount === 0) {
        spikes[
          wrap(floor((-angleOfs - PI / 4) / ((PI * 2) / spikeCount)), 0, spikeCount)
        ].height = 1;
        spikes[
          wrap(
            floor((-angleOfs - (PI / 4) * 3) / ((PI * 2) / spikeCount)),
            0,
            spikeCount
          )
        ].height = 1;
        addBonus();
      }

      function addBonus() {
        times(ceil(validSpikeCount / 9), () => {
          bonuses.push({
            angle: (-PI / 3) * 2 + rnds((PI / 4) * 3),
            radius: rnd(10, 30),
          });
        });
      }
    }
    window.update = update;
  },
  skyfloor() {
    title = "SKY FLOOR";

    description = `
    [Slide] Move
    `;

    characters = [];

    options = {
      theme: "pixel",
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingParticleFront: true,
      isDrawingScoreFront: true,
      seed: 100,
    };

    /** @type {{pos: Vector, size: Vector}[]} */
    let floors;
    let nextFloorDist;
    /** @type {{pos: Vector, speed: number, angle: number, ticks: number}[]} */
    let fans;
    /** @type {Vector[]} */
    let coins;
    /** @type {{pos: Vector, vel: Vector, radius: number, isOut: boolean}} */
    let ball;
    /** @type {{pos: Vector, width: number, angle: number }[]} */
    let lines;
    let nextLineDist;
    /** @type {Vector} */
    let scr;
    let multiplier;
    const ballRadius = 2;

    function update() {
      if (!ticks) {
        floors = [{ pos: vec(50, 50), size: vec(80, 150) }];
        fans = [];
        coins = [];
        nextFloorDist = 0;
        ball = { pos: vec(50, 90), vel: vec(), radius: ballRadius, isOut: false };
        lines = [];
        nextLineDist = 0;
        scr = vec();
        multiplier = 1;
      }
      scr.set();
      if (ball.pos.x < 45) {
        scr.x += (45 - ball.pos.x) * 0.1;
      } else if (ball.pos.x > 55) {
        scr.x += (55 - ball.pos.x) * 0.1;
      }
      if (ball.pos.y < 80) {
        scr.y += (80 - ball.pos.y) * 0.1;
      }
      nextLineDist -= scr.y * 0.2;
      if (nextLineDist < 0) {
        lines.push({
          pos: vec(rnd(99), -20),
          width: rnd(5, 20),
          angle: rnd() < 0.1 ? rnd(PI * 2) : (rndi(2) * PI) / 2,
        });
        nextLineDist += rnd(5, 10);
      }
      color("light_yellow");
      remove(lines, (l) => {
        l.pos.x += scr.x * 0.2;
        l.pos.y += scr.y * 0.2;
        bar(l.pos, l.width, 1, l.angle);
        return l.pos.y > 110;
      });
      nextFloorDist -= scr.y;
      if (nextFloorDist < 0) {
        const lf = floors[floors.length - 1];
        let x, w;
        for (let i = 0; i < 9; i++) {
          x = rnd(99);
          w = rnd(30, 80);
          if (abs(x - lf.pos.x) < (w + lf.size.x) / 2) {
            break;
          } else {
            x = lf.pos.x;
            w = lf.size.x;
          }
        }
        const h = rnd(30, 99);
        floors.push({ pos: vec(x, -h / 2 - 20), size: vec(w, h) });
        times(rndi(ceil(h / 30)), () => {
          const wy = rndi(2) * 2 - 1;
          fans.push({
            pos: vec(x + rnd(w * 0.6, w * 0.7) * wy, -h / 2 - 20 + rnds(h * 0.4)),
            speed: rnd(1, 2),
            angle: (wy === -1 ? 0 : PI) + rnds(PI / 8),
            ticks: 0,
          });
        });
        const cc = rndi(ceil(h / 10));
        let cy = rnds(h * 0.5) - (cc * 10) / 2;
        const cx = x + rnds(w * 0.2);
        times(cc, () => {
          if (cy > -h * 0.3 && cy < h * 0.3) {
            coins.push(vec(cx, cy - h / 2 - 20));
          }
          cy += 10;
        });
        nextFloorDist = rnd(h * 0.6, h * 0.8);
      }
      color("light_blue");
      remove(floors, (f) => {
        f.pos.add(scr);
        box(f.pos, f.size);
        return f.pos.y - f.size.y / 2 > 99;
      });
      color("black");
      remove(fans, (f) => {
        f.ticks += f.speed * f.speed;
        f.pos.add(scr);
        const oa = abs(wrap(f.pos.angleTo(ball.pos) - f.angle, -PI, PI));
        const d = f.pos.distanceTo(ball.pos) + 1;
        const fr = ((f.speed * clamp(PI / 4 - oa, 0, PI / 4)) / d) * 3;
        ball.vel.addWithAngle(f.angle, fr);
        box(vec(f.pos).addWithAngle(f.angle + PI, 5), 3);
        const c = bar(f.pos, cos(f.ticks * 0.1) * 9, 3, f.angle + PI / 2)
          .isColliding.rect;
        if (f.pos.y < -9 && (c.light_blue || c.black)) {
          return true;
        }
        particle(f.pos, f.speed * 0.2, f.speed * f.speed, f.angle, PI / 4);
        return f.pos.y > 105;
      });
      const o = input.pos.x - ball.pos.x;
      ball.vel.x += o * o * 0.0001 * (o < 0 ? -1 : 1);
      ball.vel.y -= 0.1;
      ball.vel.mul(0.95);
      ball.vel.y *= 1 - clamp(0.03 * sqrt(abs(o)), 0, 0.5);
      ball.pos.x += ball.vel.x * sqrt(difficulty);
      ball.pos.y += ball.vel.y * sqrt(difficulty);
      ball.pos.add(scr);
      ball.pos.y -= difficulty * 0.1;
      color("red");
      if (arc(ball.pos, ball.radius, 3).isColliding.rect.light_blue) {
        ball.isOut = false;
        ball.radius += (ballRadius - ball.radius) * 0.1;
      } else {
        play("hit");
        if (!ball.isOut) {
          ball.vel.x /= 2;
          ball.isOut = true;
        }
        ball.radius *= 0.925;
        if (ball.radius < 0.1) {
          play("explosion");
          end();
        }
      }
      color("blue");
      arc(ball.pos, 0.1, 3);
      color("yellow");
      remove(coins, (c) => {
        c.add(scr);
        if (box(c, 8).isColliding.rect.red) {
          play("coin");
          addScore(multiplier, c);
          particle(c);
          multiplier++;
          return true;
        }
        if (c.y > 105) {
          if (multiplier > 1) {
            multiplier--;
          }
          return true;
        }
      });
    }
    window.update = update;
  },
  survivor() {
    title = "SURVIVOR";

    description = `
    [Tap] Jump
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  ll
     l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  l
        l
      `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 16,
    };

    let players;
    let downedPlayers;
    const playersCount = 9;
    let barrel;

    function update() {
      if (!ticks) {
        players = [];
        downedPlayers = [];
        barrel = undefined;
      }
      if (barrel == null) {
        addPlayers();
        const r = rnd(5, 25);
        barrel = {
          pos: vec(120 + r, 93 - r),
          vx: rnd(1, 2) / sqrt(r * 0.3 + 1),
          r,
          angle: rnd(PI * 2),
        };
      }
      barrel.pos.x -= barrel.vx * difficulty;
      arc(
        barrel.pos,
        barrel.r,
        3 + barrel.r * 0.1,
        barrel.angle,
        barrel.angle + PI
      );
      arc(
        barrel.pos,
        barrel.r,
        3 + barrel.r * 0.1,
        barrel.angle + PI,
        barrel.angle + PI + PI
      );
      barrel.angle -= (barrel.vx / barrel.r) * 1;
      particle(
        barrel.pos.x,
        barrel.pos.y + barrel.r,
        barrel.r * 0.05,
        barrel.vx * 5,
        -0.1,
        0.2
      );
      barrel.ticks++;
      rect(0, 93, 99, 7);
      let addingPlayerCount = 0;
      players = players.filter((p) => {
        p.ticks++;
        if (p.underFoot == null) {
          players.forEach((ap) => {
            if (p !== ap && p.isOnFloor && p.pos.distanceTo(ap.pos) < 4) {
              play("select");
              let bp = p;
              for (let i = 0; i < 99; i++) {
                if (bp.underFoot == null) {
                  break;
                }
                bp = bp.underFoot;
              }
              let tp = ap;
              for (let i = 0; i < 99; i++) {
                if (tp.onHead == null) {
                  break;
                }
                tp = tp.onHead;
              }
              tp.onHead = bp;
              bp.underFoot = tp;
              let rp = p;
              for (let i = 0; i < 99; i++) {
                rp.isJumped = rp.isOnFloor = false;
                if (rp.onHead == null) {
                  break;
                }
                rp = rp.onHead;
              }
              rp = p;
              for (let i = 0; i < 99; i++) {
                rp.isJumped = rp.isOnFloor = false;
                if (rp.underFoot == null) {
                  break;
                }
                rp = rp.underFoot;
              }
            }
          });
        }
        if (
          input.isJustPressed &&
          (p.isOnFloor || (p.underFoot != null && p.underFoot.isJumped))
        ) {
          play("jump");
          p.vel.set(0, -1.5);
          particle(p.pos, 10, 2, PI / 2, 0.5);
          p.isOnFloor = false;
          p.isJumping = true;
          if (p.underFoot != null) {
            p.underFoot.onHead = undefined;
            p.underFoot = undefined;
          }
        }
        if (p.underFoot != null) {
          p.pos.set(p.underFoot.pos).add(0, -6);
          p.vel.set();
        } else {
          p.pos.add(p.vel.x * difficulty, p.vel.y * difficulty);
          p.vel.x *= 0.95;
          if ((p.pos.x < 7 && p.vel.x < 0) || (p.pos.x >= 77 && p.vel.x > 0)) {
            p.vel.x *= -0.5;
          }
          if (p.pos.x < 50) {
            p.vel.x += 0.01 * sqrt(50 - p.pos.x + 1);
          } else {
            p.vel.x -= 0.01 * sqrt(p.pos.x - 50 + 1);
          }
          if (p.isOnFloor) {
            if (p.pos.x < barrel.pos.x) {
              p.vel.x -= (0.1 * sqrt(barrel.r)) / sqrt(barrel.pos.x - p.pos.x + 1);
            }
          } else {
            p.vel.y += 0.1;
            if (p.pos.y > 90) {
              p.pos.y = 90;
              p.isOnFloor = true;
              p.isJumped = false;
              p.vel.y = 0;
            }
          }
          if (p.pos.y < 0 && p.vel.y < 0) {
            p.vel.y *= -0.5;
          }
        }
        if (
          char(addWithCharCode("a", floor(p.ticks / 30) % 2), p.pos).isColliding
            .rect.black
        ) {
          if (p.onHead != null) {
            p.onHead.underFoot = undefined;
            p.onHead.isJumping = true;
          }
          if (p.underFoot != null) {
            p.underFoot.onHead = undefined;
          }
          play("hit");
          downedPlayers.push({
            pos: vec(p.pos),
            vel: vec(p.vel).add(-barrel.vx * 2, 0),
          });
          return false;
        }
        if (!p.pos.isInRect(0, -50, 100, 150)) {
          addingPlayerCount++;
          return false;
        }
        return true;
      });
      times(addingPlayerCount, addPlayer);
      players.forEach((p) => {
        if (p.isJumping) {
          p.isJumped = true;
          p.isJumping = false;
        }
      });
      if (players.length <= 0) {
        play("lucky");
        end();
      }
      downedPlayers = downedPlayers.filter((p) => {
        p.pos.add(p.vel);
        p.vel.y += 0.2;
        char("a", p.pos, { mirror: { y: -1 } });
        return p.pos.y < 105;
      });
      if (barrel.pos.x < -barrel.r) {
        barrel = undefined;
        addScore(players.length, 10, 50);
      }
    }

    function addPlayers() {
      play("powerUp");
      while (players.length < playersCount) {
        addPlayer();
      }
    }

    function addPlayer() {
      players.push({
        pos: vec(rnd(10, 40), rnd(-9, 0)),
        vel: vec(rnds(1), rnd(1)),
        isOnFloor: false,
        isJumping: false,
        isJumped: false,
        underFoot: undefined,
        onHead: undefined,
        ticks: rndi(60),
      });
    }
    window.update = update;
  },
  tapej() {
    title = "TAPE J";

    description = `
    [Hold]    Pull
    [Release] Release
    `;

    characters = [];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 3,
    };

    /** @type {{x: number, size: Vector}[]} */
    let rects;
    let nextRectDist;
    /** @type {{from: Vector, to: Vector}[]} */
    let tapes;
    /**
     * @type {{
     * from: Vector, to: Vector, type: "ground" | "up" | "top" | "down", rect
     * }}
     */
    let head;
    /** @type {{pos: Vector, vel: Vector, size: number}[]} */
    let fires;
    let nextFireTicks;
    let scr;
    let dist;
    const groundY = 90;

    function update() {
      if (!ticks) {
        rects = [];
        nextRectDist = 0;
        tapes = [];
        head = {
          from: vec(100, groundY - 1),
          to: vec(100, groundY - 1),
          type: "ground",
          rect: undefined,
        };
        fires = [];
        nextFireTicks = 100;
        scr = 0;
        dist = 0;
      }
      if (input.isJustPressed) {
        play("select");
      }
      if (input.isPressed) {
        const spd = difficulty;
        dist += spd;
        switch (head.type) {
          case "ground":
            head.to.x += spd;
            break;
          case "up":
            head.to.y -= spd;
            if (head.to.y < groundY - head.rect.size.y) {
              head.to.y = groundY - head.rect.size.y;
              tapes.push({
                from: vec(head.from),
                to: vec(head.to),
              });
              head.type = "top";
              play("coin");
              head.from.set(head.to);
            }
            break;
          case "top":
            head.to.x += spd;
            if (head.to.x > head.rect.x + head.rect.size.x + 1) {
              head.to.x = head.rect.x + head.rect.size.x + 1;
              tapes.push({
                from: vec(head.from),
                to: vec(head.to),
              });
              head.type = "down";
              play("coin");
              head.from.set(head.to);
            }
            break;
          case "down":
            head.to.y += spd;
            if (head.to.y > groundY - 1) {
              head.to.y = groundY - 1;
              tapes.push({
                from: vec(head.from),
                to: vec(head.to),
              });
              head.type = "ground";
              play("coin");
              head.from.set(head.to);
              head.to.x += 3;
              head.rect = undefined;
            }
            break;
        }
      } else {
        if (dist > 0) {
          play("powerUp");
          addScore(floor(sqrt(dist) * dist * 0.1 + 1), head.to);
          dist = 0;
        }
        if (tapes.length > 0) {
          const t = tapes[0];
          t.from.x += (t.to.x - t.from.x) * 0.2 * sqrt(difficulty);
          t.from.y += (t.to.y - t.from.y) * 0.2 * sqrt(difficulty);
          if (t.from.distanceTo(t.to) < 3) {
            tapes.splice(0, 1);
          }
        } else {
          head.from.x += (head.to.x - head.from.x) * 0.2 * sqrt(difficulty);
          head.from.y += (head.to.y - head.from.y) * 0.2 * sqrt(difficulty);
        }
      }
      head.from.x -= scr;
      if (head.from.x < 0) {
        head.from.x = 0;
      }
      if (head.to.x < 0) {
        play("explosion");
        end();
      }
      head.to.x -= scr;
      color("black");
      remove(tapes, (t) => {
        t.from.x -= scr;
        if (t.from.x < 0) {
          t.from.x = 0;
        }
        t.to.x -= scr;
        line(t.from, t.to);
        return t.to.x < 0;
      });
      line(head.from, head.to, 3);
      color("light_yellow");
      let j = tapes.length > 0 ? tapes[0].from : head.from;
      box(j.x - 1, j.y - 1, 5, 5);
      color("purple");
      box(head.to, 3, 3);
      scr = difficulty * 0.1;
      if (head.to.x > 50) {
        scr += (head.to.x - 50) * 0.1;
      }
      nextRectDist -= scr;
      if (nextRectDist < 0) {
        const w = rnd(20, 40);
        rects.push({ x: 200, size: vec(w, rnd(10, 50)) });
        nextRectDist = w + rnd(20, 70);
      }
      color("light_black");
      rect(0, groundY, 200, 100 - groundY);
      remove(rects, (r) => {
        if (
          rect(r.x, 90, r.size.x, -r.size.y).isColliding.rect.purple &&
          head.type === "ground"
        ) {
          const to = vec(r.x - 1, groundY - 1);
          tapes.push({ from: vec(head.from), to });
          head.from.set(to);
          head.to.set(to);
          head.type = "up";
          play("coin");
          head.rect = r;
        }
        r.x -= scr;
        return r.x < -r.size.x;
      });
      nextFireTicks--;
      if (nextFireTicks < 0) {
        play("laser");
        const size = rnd(5, 15);
        const f = {
          pos: vec(rnd(150, 220), -size),
          vel: vec(-rnd(0.5, 1), rnd(0.8, 1.2)),
          size,
        };
        f.vel.mul(difficulty);
        fires.push(f);
        nextFireTicks = rnd(40, 60) / difficulty;
      }
      color("red");
      remove(fires, (f) => {
        f.pos.add(f.vel);
        f.pos.x -= scr;
        const cl = box(f.pos, f.size, f.size).isColliding.rect;
        particle(
          f.pos.x + rnds(f.size / 2),
          f.pos.y + rnds(f.size / 2),
          (rnd() * f.size) / 2,
          -f.vel.length,
          f.vel.angle,
          0.3
        );
        if (cl.black || cl.purple || cl.light_yellow) {
          play("explosion");
          end();
        }
        if (cl.light_black || f.pos.y > groundY) {
          play("hit");
          particle(f.pos, f.size * 5);
          return true;
        }
      });
    }
    window.update = update;
  },
  tappump() {
    title = "TAPPUMP";

    description = `
    [Tap]  Jump
    [Hold] Pump
    `;

    characters = [
      `
    r r r
     r r
    rrRrr
     r r
    r r r
    `,
      `
     yyyy
    y yyYy
    y yyYy
    y yyYy
    y yyYy
     yyyy
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 7,
    };

    /** @type {{pos: Vector, vel: Vector, radius: number, rv: number}} */
    let player;
    /** @type {Vector[]} */
    let spikes;
    let nextSpikeDist;
    /** @type {Vector[]} */
    let coins;
    let coinY;
    let coinVy;
    let nextCoinDist;

    function update() {
      if (!ticks) {
        player = { pos: vec(10, 20), vel: vec(), radius: 1, rv: 0 };
        spikes = [];
        coins = [];
        coinY = 50;
        coinVy = 0;
        nextSpikeDist = 40;
        nextCoinDist = 0;
      }
      const scr = player.pos.x > 20 ? (player.pos.x - 20) * 0.2 : 0;
      nextSpikeDist -= scr;
      if (nextSpikeDist < 0) {
        play("laser");
        spikes.push(vec(103, rnd(99)));
        nextSpikeDist += rnd(40, 140);
      }
      color("black");
      remove(spikes, (s) => {
        s.x -= scr;
        char("a", s);
        return s.x < -2;
      });
      color("green");
      player.vel.x = difficulty;
      if (input.isJustPressed) {
        play("select");
        player.vel.y -= sqrt(difficulty) * 2;
      }
      player.vel.y -= sqrt(difficulty) * (input.isPressed ? 0.03 : -0.12);
      if (input.isPressed) {
        player.rv += difficulty * 0.08;
        player.radius += player.rv;
      } else {
        player.radius += (1 - player.radius) * 0.04 * difficulty;
        player.rv = 0;
      }
      player.pos.add(player.vel);
      player.pos.x -= scr;
      const c = arc(player.pos, player.radius, 5).isColliding.char;
      if (
        c.a ||
        player.pos.y < -5 - player.radius ||
        player.pos.y > 105 + player.radius
      ) {
        play("explosion");
        end();
      }
      color("black");
      nextCoinDist -= scr;
      coinVy += rnds(0.1);
      coinVy *= 0.98;
      coinY += coinVy;
      if ((coinY < 10 && coinVy < 0) || (coinY > 90 && coinVy > 0)) {
        coinVy *= -1;
      }
      if (nextCoinDist < 0) {
        coins.push(vec(103, coinY + rnds(9)));
        nextCoinDist += rnd(6, 9);
      }
      remove(coins, (c) => {
        c.x -= scr;
        const cl = char("b", c).isColliding;
        if (cl.rect.green) {
          const sc = ceil(player.radius);
          play(sc < 20 ? "coin" : "powerUp");
          addScore(sc, c);
          return true;
        }
        return cl.char.a || c.x < -3;
      });
    }
    window.update = update;
  },
  turbulent() {
    title = "TURBULENT";

    description = `
    [Tap] Jump
    `;

    characters = [];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 300,
    };

    /** @type {{height: number, angle: number, va: number, x: number}[]} */
    let waves;
    /** @type {Vector[]} */
    let points;
    /** @type {{x: number, vx: number}[]} */
    let mines;
    let nextMineDist;
    /**
     * @type {{pos: Vector, pp: Vector, vel: Vector, angle: number,
     * state: "float" | "jump"
     * }}
     */
    let ship;
    let jumpX;

    function update() {
      if (!ticks) {
        waves = times(7, (i) => {
          return {
            height: rnd(10, 30),
            angle: (i % 2) * PI + rnds(PI / 4),
            va: rnd(0.01, 0.02),
            x: i * 20 - 20,
          };
        });
        points = times(25, (i) => vec());
        mines = [];
        nextMineDist = 0;
        ship = {
          pos: vec(40, 60),
          pp: vec(40, 60),
          vel: vec(),
          angle: 0,
          state: "float",
        };
      }
      let scr = 0.1 * difficulty;
      if (ship.pos.x > 50) {
        scr += (ship.pos.x - 50) * 0.1;
      }
      waves.forEach((w, i) => {
        w.x -= scr;
        if (w.x < -20) {
          w.x += 140;
          w.height = rnd(10, 30);
          w.angle = rnd(PI * 2);
          w.va = rnd(0.01, 0.02 * sqrt(difficulty));
        }
        w.angle += w.va;
        points[i * 4].set(w.x, 60 + sin(w.angle) * w.height);
      });
      color("blue");
      points.forEach((p, i) => {
        const im = i % 4;
        if (im !== 0) {
          let pp = points[floor(i / 4) * 4];
          let np = points[(floor(i / 4) + 1) * 4];
          const r = [0.2, 0.5, 0.8][im - 1];
          p.set(pp.x + 5 * im, pp.y * (1 - r) + np.y * r);
        }
        let pp = points[wrap(i - 1, 0, points.length)];
        if (pp.x < p.x) {
          line(pp, p);
        }
      });
      nextMineDist -= scr;
      if (nextMineDist < 0) {
        mines.push({ x: 103, vx: 0 });
        nextMineDist = rnd(100, 120) / sqrt(difficulty);
      }
      color("red");
      remove(mines, (m) => {
        m.x -= scr;
        const [pp, np] = getPoints(m.x);
        if (np == null) {
          return true;
        }
        const oy = np.y - pp.y;
        m.vx += oy * 0.001;
        m.vx *= 0.9;
        m.x += m.vx * sqrt(difficulty);
        const r = (m.x - pp.x) / (np.x - pp.x);
        text("*", m.x, pp.y + oy * r - 5);
        return m.x < -3;
      });
      let sa;
      if (ship.state === "float") {
        const [pp, np] = getPoints(ship.pos.x);
        if (np != null) {
          const oy = np.y - pp.y;
          ship.vel.x += oy * 0.002;
          ship.vel.x *= 0.925;
          ship.vel.x += 0.025;
          ship.pos.x += ship.vel.x;
          const r = (ship.pos.x - pp.x) / (np.x - pp.x);
          ship.pos.y = pp.y + oy * r;
          sa = pp.angleTo(np);
        }
        if (input.isJustPressed) {
          play("jump");
          jumpX = ship.pos.x;
          ship.vel.x = (ship.pos.x - ship.pp.x) * 2;
          ship.vel.y = (ship.pos.y - ship.pp.y) * 5;
          ship.vel.addWithAngle(sa - PI / 2, 1);
          if (ship.vel.y > -1) {
            ship.vel.y = -1;
          }
          ship.pos.add(ship.vel);
          ship.state = "jump";
        }
      } else {
        jumpX -= scr;
        ship.vel.x += 0.005;
        ship.vel.y += input.isPressed ? 0.02 : 0.1;
        ship.vel.mul(0.98);
        ship.pos.add(ship.vel);
        sa = ship.vel.angle;
      }
      ship.pos.x -= scr;
      ship.pos.clamp(5, 95, 5, 95);
      ship.pp.set(ship.pos);
      ship.angle += wrap(sa - ship.angle, -PI, PI) * 0.1;
      sa = ship.angle;
      const p = vec(ship.pos);
      p.addWithAngle(sa - PI * 0.5, 2);
      color("red");
      bar(p, 3, 2, sa);
      p.addWithAngle(sa - PI * 0.4, 2);
      color("black");
      bar(p, 4, 2, sa);
      p.addWithAngle(sa - PI * 0.6, 2);
      const c = bar(p, 1, 2, sa).isColliding;
      if (ship.state === "jump" && c.rect.blue) {
        const d = ship.pos.x - jumpX;
        play("hit");
        if (d > 0) {
          play("powerUp");
          addScore(ceil(sqrt(d * d)), ship.pos);
        }
        ship.state = "float";
        ship.vel.x *= 0.5;
      }
      if (c.text["*"]) {
        play("explosion");
        end();
      }

      function getPoints(x) {
        let pp;
        let np;
        for (let i = 0; i < points.length; i++) {
          pp = points[wrap(i - 1, 0, points.length)];
          np = points[i];
          if (pp.x > np.x) {
            continue;
          }
          if (pp.x <= x && x < np.x) {
            return [pp, np];
          }
        }
        return [undefined, undefined];
      }
    }
    window.update = update;
  },
  zartan() {
    title = "ZARTAN";

    description = `
    [Hold]
     Hold rope
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    let piles;
    let p, v;
    let anchor;
    let nearest;
    let scr;
    let minDist;
    let dist;
    let nextAnchorDist;

    function update() {
      if (!ticks) {
        piles = [];
        p = vec(99, (nextAnchorDist = 9));
        v = vec();
        anchor = nearest = null;
      }
      score += scr = (p.x > 30 ? (p.x - 30) * 0.1 : 0) + difficulty * 0.1;
      p.x -= scr;
      if ((v.y += 0.02) < 0 && p.y < 0) {
        v.y *= -1;
      }
      if (p.y > 99) {
        play("lucky");
        end();
      }
      p.add(v.mul(0.99));
      color("green");
      box(p, 7, 7);
      minDist = 99;
      piles.map((m) => {
        dist = abs(m.y - p.y);
        if (m.x > p.x && dist < minDist) {
          minDist = dist;
          nearest = m;
        }
      });
      color("cyan");
      if (nearest) {
        box(nearest, 9, 9);
        if (input.isJustPressed) {
          play("select");
          anchor = nearest;
        }
      }
      if (input.isPressed && anchor) {
        v.add(vec(anchor).sub(p).div(199));
        line(p, anchor);
        if (anchor.x < 0) {
          anchor = null;
        }
      }
      if (input.isJustReleased) {
        anchor = null;
      }
      if ((nextAnchorDist -= scr) < 0) {
        nextAnchorDist += rnd(9, 66);
        piles.push(vec(99, rnd(66)));
      }
      color("black");
      piles = piles.filter((m) => {
        m.x -= scr;
        box(m, 5, 5);
        return m.x > 0;
      });
    }
    window.update = update;
  },
  bblast() {
    title = "B BLAST";

    description = `
    [Hold]
     Select area
    [Release]
     Erase balls
    `;

    characters = [];

    options = {
      theme: "shapeDark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 5,
    };

    /**
     * @type {{
     * pos: Vector, vel: Vector, radius: number, targetRadius: number, isRed:boolean
     * }[]}
     */
    let balls;
    let nextBallTicks;
    let nextRedBallTicks;
    let pos;
    let radius;
    let radiusSlowTicks;

    function update() {
      if (!ticks) {
        balls = [];
        nextRedBallTicks = 0;
        nextBallTicks = 60;
        pos = vec();
        radius = undefined;
        radiusSlowTicks = 0;
      }
      nextRedBallTicks--;
      if (nextRedBallTicks < 0) {
        play("jump");
        balls.push({
          pos: vec(rnd(19, 80), 10),
          vel: vec(),
          radius: 0,
          targetRadius: 9,
          isRed: true,
        });
        nextRedBallTicks = 300 / difficulty;
      }
      nextBallTicks--;
      if (nextBallTicks < 0) {
        play("hit");
        balls.push({
          pos: vec(rnd(9, 90), rnd(20, 80)),
          vel: vec(),
          radius: 0,
          targetRadius: rnd(5, 10),
          isRed: false,
        });
        nextBallTicks = 30 / difficulty;
      }
      let hasRed = false;
      remove(balls, (b) => {
        b.radius += (b.targetRadius - b.radius) * 0.05;
        balls.forEach((ob) => {
          if (b === ob) {
            return;
          }
          const d = b.pos.distanceTo(ob.pos) - b.radius - ob.radius;
          if (d < 0) {
            b.vel.addWithAngle(ob.pos.angleTo(b.pos), -d / b.radius);
          }
        });
        if (
          (b.pos.x < b.radius && b.vel.x < 0) ||
          (b.pos.x > 99 - b.radius && b.vel.x > 0)
        ) {
          b.vel.x *= -0.7;
        }
        if (b.pos.y > 110 - b.radius && b.vel.y > 0) {
          b.vel.y *= -0.7;
        }
        b.vel.y += 0.05;
        b.vel.mul(0.95);
        if (b.vel.length > 1) {
          b.vel.mul(0.5);
        }
        b.pos.add(b.vel);
        if (b.isRed) {
          hasRed = true;
          if (b.pos.y > 99 - b.radius) {
            play("coin");
            addScore(10, b.pos);
            b.isRed = false;
          }
        }
        color(b.isRed ? "red" : "black");
        arc(b.pos, b.radius, b.radius * 0.4);
        if (b.pos.y - b.radius < 0) {
          play("lucky");
          color("red");
          text("X", b.pos.x, 7);
          end();
        }
      });
      if (!hasRed) {
        nextRedBallTicks = 0;
      }
      if (input.isJustPressed) {
        play("select");
        pos.set(input.pos).clamp(0, 99, 0, 99);
        radius = 1;
      }
      if (radius != null && input.isPressed) {
        radius += 0.5 * difficulty * (1 - radiusSlowTicks / 60);
        color("yellow");
        arc(pos, radius, 2);
      }
      if (radius != null && input.isJustReleased) {
        play("laser");
        radiusSlowTicks = 60;
        let multiplier = 1;
        const redPoss = [];
        remove(balls, (b) => {
          if (b.pos.distanceTo(pos) - b.radius - radius < 0) {
            if (b.isRed) {
              play("explosion");
              redPoss.push(b.pos);
              color("red");
              particle(b.pos, 30, 4);
            } else {
              play("coin");
              color("black");
              particle(b.pos, b.radius, b.radius * 0.3);
            }
            addScore(multiplier, b.pos);
            multiplier++;
            return true;
          }
        });
        redPoss.forEach((p) => {
          times(9, () => {
            balls.push({
              pos: vec(p.x + rnds(3), p.y + rnds(3)),
              vel: vec(),
              radius: 0,
              targetRadius: rnd(12, 15),
              isRed: false,
            });
          });
        });
      }
      if (radiusSlowTicks > 0) {
        radiusSlowTicks--;
      }
    }
    window.update = update;
  },
  bmath() {
    title = "B MATH";

    description = `
    [Tap] Answer
    `;

    characters = [];

    options = {
      theme: "crt",
      seed: 1,
    };

    /** @type {number[]} */
    let values;
    /** @type {"+" | "-" | "X" | "/"} */
    let operator;
    /** @type {number[]} */
    let anss;
    let ans;
    let leftTime;
    let targetTime;
    let ansTicks;
    let ansIndex;
    let multiplier;

    function update() {
      const sd = sqrt(difficulty);
      const cd = clamp((difficulty - 1) * 2, 0, 1);
      if (!ticks) {
        values = times(2, () => 0);
        anss = times(5, () => 0);
        nextQuestion();
        leftTime = PI * 2;
        ansTicks = 0;
        ansIndex = 0;
        multiplier = 1;
        sss.setTempo(90);
        sss.playMml(bgmMml);
      }
      color("black");
      text(`x${multiplier}`, 3, 9);
      text(`${values[0]}`, 50 - (values[0] > 9 ? 6 : 0), 36);
      text(`${values[1]}`, 50 - (values[1] > 9 ? 6 : 0), 45);
      text(operator, 35, 41);
      rect(25, 50, 40, 1);
      if (ansTicks > 0) {
        text(`${ans}`, 50 - (ans > 9 ? 6 : 0), 55);
        leftTime += (targetTime - leftTime) * 0.1;
        ansTicks--;
        if (ansTicks <= 0) {
          nextQuestion();
        }
      } else {
        ansIndex = floor(input.pos.x / 20);
        if (input.isJustPressed) {
          if (ansIndex >= 0 && ansIndex < 5) {
            ansTicks = 30 / sd;
            addScore(ceil(leftTime * 9 * multiplier));
            const tt = leftTime + (PI / 2) * (anss[ansIndex] === ans ? 2 : -1);
            if (anss[ansIndex] === ans) {
              if (tt >= PI * 2) {
                multiplier++;
                play("powerUp");
              } else {
                play("coin");
              }
            } else {
              if (multiplier > 1) {
                multiplier--;
                play("explosion");
              }
            }
            targetTime = clamp(tt, 0, PI * 2);
          }
        }
      }
      leftTime -= sd * 0.01;
      if (leftTime < 0) {
        leftTime = 0;
        text(`${ans}`, 50 - (ans > 9 ? 6 : 0), 55);
        sss.stopMml();
        play("explosion");
        end();
      }
      arc(45, 45, 33, 3, PI / 2 + leftTime, PI / 2);
      anss.forEach((a, i) => {
        color("black");
        if (ansIndex === i) {
          box(i * 20 + 10, 85, 18, 8);
          if (ansTicks > 0) {
            text(`${a === ans ? "OK" : "NG"}`, i * 20 + 7, 92);
          }
          color("white");
        }
        text(`${a}`, i * 20 + 13 - (a > 9 ? 6 : 0), 85);
      });

      function nextQuestion() {
        operator =
          rnd(cd) > 0.9 ? "/" : rnd(cd) > 0.7 ? "X" : rnd(cd) > 0.5 ? "-" : "+";
        if (operator === "/" || operator === "X") {
          values[1] = rndi(2, 10);
          ans = floor(rnd(10, 100) / values[1]);
          values[0] = values[1] * ans;
          if (operator === "X") {
            const a = ans;
            ans = values[0];
            values[0] = a;
            if (rnd() < 0.5) {
              const v0 = values[0];
              values[0] = values[1];
              values[1] = v0;
            }
          }
        } else {
          ans = rndi(10, 100);
          values[0] = rndi(1, ans);
          values[1] = ans - values[0];
          if (operator === "-") {
            const v0 = values[0];
            values[0] = ans;
            ans = values[1];
            values[1] = v0;
          }
        }
        const ci = rndi(5);
        times(5, (i) => {
          if (i === ci) {
            anss[i] = ans;
            return;
          }
          for (let j = 0; j < 9; j++) {
            let a = ans + rnds(5);
            if (rnd() < 0.3) {
              a += a * rnds(0.1, 0.2);
            }
            a = clamp(round(a), 1, 99);
            anss[i] = a;
            let iv = a !== ans;
            for (let k = 0; k < i; k++) {
              if (anss[k] === a) {
                iv = false;
              }
            }
            if (iv) {
              break;
            }
          }
        });
      }
    }

    const bgmMml = [
      "@select@s932484663 v25 l16 o4 ddd>d<ddc+>d <dd+f>d+<dc>d<b ccc>d+<cd>cc <cdc+>d<dd+f>d",
      "@select@s596044616 v25 l16 o5 <g>ara<d>d<g+a ga+f>d+<g>g<g>f+ <g>g<grg>agg cac+add+fa",
      "@click@d@s295759538 v50 l16 o4 cr8.cr2^8. c r8.cr2^8.",
      "@explosion@d@s643964207 v40 l16 o4 r4.^16c r2.^8. c r2",
      "@hit@d@s775900152 v50 l16 o4 r8cr8.cr2^8. c r8.cr2^16",
    ];
    window.update = update;
  },
  breedc() {
    title = "BREED C";

    description = `
    [Tap]
     Erase blocks
     (4 or more
      linked)
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 1,
    };

    /** @type {number[][]} */
    let grid;
    /** @type {number[][]} */
    let prevGrid;
    /** @type {boolean[][]} */
    let erasingGrid;
    let erasingTicks;
    let erasingCount;
    let nextGridTicks;
    let nextGridCount;
    /** @type {number[]} */
    let pressedTicks;
    let multiplier;
    const gridSize = 15;
    const colorCount = 4;
    const colors = ["red", "green", "blue", "yellow"];

    function update() {
      const cgp = floor(gridSize / 2);
      if (!ticks) {
        grid = times(gridSize, () => times(gridSize, () => -1));
        prevGrid = times(gridSize, () => times(gridSize, () => -1));
        erasingGrid = times(gridSize, () => times(gridSize, () => false));
        nextGridTicks = 0;
        nextGridCount = 0;
        erasingTicks = 0;
        multiplier = 1;
      }
      const ip = vec(
        floor((input.pos.x - 50) / 6 + gridSize / 2),
        floor((input.pos.y - 53) / 6 + gridSize / 2)
      );
      if (ip.isInRect(0, 0, gridSize, gridSize)) {
        color("light_black");
        box((ip.x - gridSize / 2) * 6 + 53, (ip.y - gridSize / 2) * 6 + 56, 7);
      }
      erasingTicks--;
      if (erasingTicks >= 0) {
        if (erasingTicks === 0) {
          for (let i = 0; i < 99; i++) {
            let dc =
              erasingCount % 2 === 0
                ? downHorizontal() + downVertical()
                : downVertical() + downHorizontal();
            if (dc === 0) {
              break;
            }
          }
          nextGridTicks = 120 / sqrt(difficulty);
          erasingCount++;
        }
        drawGrid();
        return;
      }
      if (grid[cgp][cgp] < 0) {
        grid[cgp][cgp] = rndi(colorCount);
      }
      if (input.isJustPressed) {
        if (ip.isInRect(0, 0, gridSize, gridSize) && grid[ip.x][ip.y] >= 0) {
          times(gridSize, (x) =>
            times(gridSize, (y) => {
              erasingGrid[x][y] = false;
            })
          );
          erasingGrid[ip.x][ip.y] = true;
          let tec = 1;
          for (let i = 0; i < 99; i++) {
            let ec = checkErasingDown() + checkErasingUp();
            tec += ec;
            if (ec === 0) {
              break;
            }
          }
          if (tec < 4) {
            play("hit");
            addScore(-tec, input.pos);
            addGrid();
            addGrid();
          } else {
            play("powerUp");
            addScore(tec * multiplier, input.pos);
            multiplier++;
            for (let x = 0; x < gridSize; x++) {
              for (let y = 0; y < gridSize; y++) {
                if (erasingGrid[x][y]) {
                  grid[x][y] = -1;
                }
              }
            }
            erasingTicks = ceil(60 / sqrt(difficulty));
            drawGrid();
            return;
          }
        } else {
          addGrid();
          addGrid();
        }
      }
      nextGridTicks--;
      if (nextGridTicks < 0) {
        addGrid();
      }
      if (drawGrid() >= gridSize * gridSize) {
        play("explosion");
        end();
      }

      function drawGrid() {
        color("black");
        text(`x${multiplier}`, 3, 9);
        let gc = 0;
        times(gridSize, (x) =>
          times(gridSize, (y) => {
            const c = grid[x][y];
            if (c >= 0) {
              // @ts-ignore
              color(colors[c]);
              box(53 + (x - gridSize / 2) * 6, 56 + (y - gridSize / 2) * 6, 5);
              gc++;
            }
          })
        );
        return gc;
      }

      function addGrid() {
        play("coin");
        multiplier = 1;
        times(gridSize, (x) =>
          times(gridSize, (y) => {
            prevGrid[x][y] = grid[x][y];
          })
        );
        if (nextGridCount % 2 === 0) {
          addHorizontal();
        } else {
          addVertical();
        }
        nextGridCount++;
        nextGridTicks = 120 / sqrt(difficulty);
      }

      function addHorizontal() {
        const cx = floor(gridSize / 2);
        for (let x = 0; x < cx - 1; x++) {
          times(gridSize, (y) => {
            grid[x][y] = prevGrid[x + 1][y];
          });
        }
        for (let x = gridSize - 1; x > cx + 1; x--) {
          times(gridSize, (y) => {
            grid[x][y] = prevGrid[x - 1][y];
          });
        }
        times(gridSize, (y) => {
          const c = prevGrid[cx][y];
          if (c >= 0) {
            const nx = rnd() < 0.5 ? -1 : 1;
            const nc = wrap(c + rndi(colorCount - 1), 0, colorCount);
            grid[cx + nx][y] = nc;
            grid[cx][y] = nc;
            grid[cx - nx][y] = c;
          }
        });
      }

      function addVertical() {
        const cy = floor(gridSize / 2);
        for (let y = 0; y < cy - 1; y++) {
          times(gridSize, (x) => {
            grid[x][y] = prevGrid[x][y + 1];
          });
        }
        for (let y = gridSize - 1; y > cy + 1; y--) {
          times(gridSize, (x) => {
            grid[x][y] = prevGrid[x][y - 1];
          });
        }
        times(gridSize, (x) => {
          const c = prevGrid[x][cy];
          if (c >= 0) {
            const ny = rnd() < 0.5 ? -1 : 1;
            const nc = wrap(c + rndi(colorCount - 1), 0, colorCount);
            grid[x][cy + ny] = nc;
            grid[x][cy] = nc;
            grid[x][cy - ny] = c;
          }
        });
      }

      function downHorizontal() {
        let dc = 0;
        const cx = floor(gridSize / 2);
        for (let x = cx; x >= 1; x--) {
          times(gridSize, (y) => {
            if (grid[x][y] === -1 && grid[x - 1][y] >= 0) {
              grid[x][y] = grid[x - 1][y];
              grid[x - 1][y] = -1;
              dc++;
            }
          });
        }
        for (let x = cx; x <= gridSize - 2; x++) {
          times(gridSize, (y) => {
            if (grid[x][y] === -1 && grid[x + 1][y] >= 0) {
              grid[x][y] = grid[x + 1][y];
              grid[x + 1][y] = -1;
              dc++;
            }
          });
        }
        return dc;
      }

      function downVertical() {
        let dc = 0;
        const cy = floor(gridSize / 2);
        for (let y = cy; y > -1; y--) {
          times(gridSize, (x) => {
            if (grid[x][y] === -1 && grid[x][y - 1] >= 0) {
              grid[x][y] = grid[x][y - 1];
              grid[x][y - 1] = -1;
              dc++;
            }
          });
        }
        for (let y = cy; y <= gridSize - 2; y++) {
          times(gridSize, (x) => {
            if (grid[x][y] === -1 && grid[x][y + 1] >= 0) {
              grid[x][y] = grid[x][y + 1];
              grid[x][y + 1] = -1;
              dc++;
            }
          });
        }
        return dc;
      }

      function checkErasingDown() {
        let ec = 0;
        for (let x = 0; x < gridSize; x++) {
          for (let y = 0; y < gridSize; y++) {
            if (!erasingGrid[x][y]) {
              continue;
            }
            const c = grid[x][y];
            if (
              x < gridSize - 1 &&
              !erasingGrid[x + 1][y] &&
              grid[x + 1][y] === c
            ) {
              erasingGrid[x + 1][y] = true;
              ec++;
            }
            if (
              y < gridSize - 1 &&
              !erasingGrid[x][y + 1] &&
              grid[x][y + 1] === c
            ) {
              erasingGrid[x][y + 1] = true;
              ec++;
            }
          }
        }
        return ec;
      }

      function checkErasingUp() {
        let ec = 0;
        for (let x = gridSize - 1; x >= 0; x--) {
          for (let y = gridSize - 1; y >= 0; y--) {
            if (!erasingGrid[x][y]) {
              continue;
            }
            const c = grid[x][y];
            if (x > 0 && !erasingGrid[x - 1][y] && grid[x - 1][y] === c) {
              erasingGrid[x - 1][y] = true;
              ec++;
            }
            if (y > 0 && !erasingGrid[x][y - 1] && grid[x][y - 1] === c) {
              erasingGrid[x][y - 1] = true;
              ec++;
            }
          }
        }
        return ec;
      }
    }
    window.update = update;
  },
  cardq() {
    title = "CARD Q";

    description = `
    [Tap]
     Pull out a card
    `;

    characters = [
      `
    l  l
    l l l
    l l l
    l l l
    l l l
    l  l
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 3,
    };

    const numChars = [
      "",
      "A",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "J",
      "Q",
      "K",
    ];

    /** @type {{num: number, pos: Vector, tPos:Vector, gPos:Vector }[]} */
    let playerCards;
    /** @type {{num: number, pos: Vector, tPos:Vector, gPos:Vector }[]} */
    let enemyCards;
    /** @type {{num: number, pos: Vector, tPos:Vector }[]} */
    let placedCards;
    /** @type { number[]} */
    let placedCardNumbers;
    let centerY;
    let targetCenterY;
    let playerPrevMoveIndex;
    let enemyPrevMoveIndex;
    let enemyNextMoveIndex;
    let enemyNextMoveTicks;
    let shuffleTicks;
    let shuffleCount;
    let penaltyIndex;
    let penaltyTicks;
    let multiplier;
    const cardIntervalX = 15;
    const cardRowCount = 5;
    const cardColumnCount = 5;

    function update() {
      if (!ticks) {
        placedCardNumbers = [2, 12];
        placedCards = times(2, (i) => {
          const pos = vec(calcPlacedCardX(i), 0);
          const tPos = vec(pos);
          return { num: placedCardNumbers[i], pos, tPos };
        });
        playerCards = times(cardColumnCount * cardRowCount, (i) => {
          const gPos = vec(i % cardColumnCount, floor(i / cardColumnCount));
          const num = gPos.y === 0 ? [1, 3, 3, 11, 13][gPos.x] : rndi(1, 14);
          const pos = calcPlayerCardPos(gPos);
          const tPos = vec(pos);
          return { num, pos, tPos, gPos };
        });
        enemyCards = times(cardColumnCount * cardRowCount, (i) => {
          const gPos = vec(i % cardColumnCount, floor(i / cardColumnCount));
          const num = rndi(1, 14);
          const pos = calcEnemyCardPos(gPos);
          const tPos = vec(pos);
          return { num, pos, tPos, gPos };
        });
        centerY = targetCenterY = 40;
        playerPrevMoveIndex = enemyPrevMoveIndex = 0;
        enemyNextMoveIndex = undefined;
        enemyNextMoveTicks = 120;
        shuffleTicks = shuffleCount = 0;
        penaltyTicks = -1;
        multiplier = 1;
      }
      shuffleTicks++;
      if (shuffleTicks > 60) {
        let isPlacable = false;
        let isPlayerPlacable = false;
        for (let i = 0; i < cardColumnCount; i++) {
          const [pi, cn, ci] = checkPlacedIndex(
            i,
            playerPrevMoveIndex,
            playerCards
          );
          if (pi >= 0) {
            isPlacable = isPlacable = true;
            break;
          }
          const [epi, ecn, eci] = checkPlacedIndex(
            i,
            enemyPrevMoveIndex,
            enemyCards
          );
          if (epi >= 0) {
            isPlacable = true;
            break;
          }
        }
        if (!isPlayerPlacable) {
          enemyNextMoveTicks *= 0.3;
        }
        shuffleCount++;
        if (!isPlacable || shuffleCount > 2) {
          play("powerUp");
          placedCards.forEach((c) => {
            c.tPos.x = c.pos.x < 50 ? -50 : 150;
          });
          placedCardNumbers = times(2, () => rndi(1, 14));
          placedCardNumbers.forEach((n, i) => {
            placedCards.push({
              num: n,
              pos: vec(i === 0 ? -5 : 105, 0),
              tPos: vec(calcPlacedCardX(i), 0),
            });
          });
          shuffleCount = 0;
        }
        shuffleTicks = 0;
      }
      const pci = floor((input.pos.x - 50) / cardIntervalX + cardColumnCount / 2);
      if (input.isJustPressed) {
        if (pci >= 0 && pci < cardColumnCount) {
          const pi = placeCard(pci, playerPrevMoveIndex, playerCards);
          if (pi < 0) {
            play("hit");
            penaltyIndex = pci;
            penaltyTicks = 60;
            targetCenterY += 5;
            multiplier = 1;
            shuffleTicks = shuffleCount = 0;
          } else {
            play("coin");
            playerPrevMoveIndex = pi;
            targetCenterY -= 5;
            addScore(multiplier, pi === 0 ? 8 : 92, centerY);
            multiplier++;
          }
        }
      }
      enemyNextMoveTicks--;
      if (enemyNextMoveTicks < 0) {
        enemyNextMoveTicks = rnd(50, 70) / sqrt(difficulty);
        if (enemyNextMoveIndex != null) {
          const [pi, cn, ci] = checkPlacedIndex(
            enemyNextMoveIndex,
            enemyPrevMoveIndex,
            enemyCards
          );
          if (pi < 0) {
            enemyNextMoveTicks *= 3;
          } else {
            play("select");
            placeCard(enemyNextMoveIndex, enemyPrevMoveIndex, enemyCards);
            enemyPrevMoveIndex = pi;
            targetCenterY += 5;
            multiplier = 1;
          }
        }
        enemyNextMoveIndex = undefined;
        let ni = rndi(cardColumnCount);
        for (let i = 0; i < cardColumnCount; i++) {
          const [pi, cn, ci] = checkPlacedIndex(ni, enemyPrevMoveIndex, enemyCards);
          if (pi >= 0) {
            if (pi !== enemyPrevMoveIndex) {
              enemyNextMoveTicks *= 1.5;
            }
            enemyNextMoveIndex = ni;
            break;
          }
          ni = wrap(ni + 1, 0, cardColumnCount);
        }
      }
      centerY += (targetCenterY - centerY) * 0.1;
      playerCards.forEach((c) => {
        movePos(c.pos, c.tPos, 0.2);
        const ec = c.gPos.y === 0 && c.gPos.x === pci ? "green" : undefined;
        drawCard(c.pos.x, c.pos.y + centerY, c.num, c.gPos.y, ec);
      });
      enemyCards.forEach((c) => {
        movePos(c.pos, c.tPos, 0.2);
        const ec =
          c.gPos.y === 0 && c.gPos.x === enemyNextMoveIndex ? "red" : undefined;
        drawCard(c.pos.x, c.pos.y + centerY, c.num, c.gPos.y, ec);
      });
      placedCards.forEach((c) => {
        movePos(c.pos, c.tPos, 0.2);
        drawCard(c.pos.x, c.pos.y + centerY, c.num, 0);
      });
      if (placedCards.length > 19) {
        placedCards.shift();
      }
      if (penaltyTicks > 0) {
        penaltyTicks--;
        color("red");
        text("X", calcCardX(penaltyIndex), centerY + 6);
        color("black");
      }
      if (targetCenterY < 16) {
        targetCenterY += (16 - targetCenterY) * 0.1;
      }
      if (centerY > 94) {
        play("explosion");
        end();
      }

      function placeCard(idx, ppi, cards) {
        const [pi, cn, ci] = checkPlacedIndex(idx, ppi, cards);
        if (pi === -1) {
          return -1;
        }
        placedCardNumbers[pi] = cn;
        const c = cards.splice(ci, 1)[0];
        placedCards.push({
          num: c.num,
          pos: c.pos,
          tPos: vec(calcPlacedCardX(pi), 0),
        });
        cards.forEach((c) => {
          if (c.gPos.x === idx) {
            c.gPos.y--;
            c.tPos =
              cards === playerCards
                ? calcPlayerCardPos(c.gPos)
                : calcEnemyCardPos(c.gPos);
          }
        });
        const gPos = vec(idx, cardRowCount - 1);
        const pos =
          cards === playerCards ? calcPlayerCardPos(gPos) : calcEnemyCardPos(gPos);
        const tPos = vec(pos);
        cards.push({ num: rndi(1, 14), pos, tPos, gPos });
        shuffleTicks = shuffleCount = 0;
        return pi;
      }

      function checkPlacedIndex(idx, ppi, cards) {
        let cn;
        let ci;
        cards.forEach((c, i) => {
          if (c.gPos.y === 0 && c.gPos.x === idx) {
            cn = c.num;
            ci = i;
          }
        });
        let pi = -1;
        placedCardNumbers.forEach((c, i) => {
          if (
            (ppi === 1 || pi === -1) &&
            (cn === wrap(c - 1, 1, 14) || cn === wrap(c + 1, 1, 14))
          ) {
            pi = i;
          }
        });
        return [pi, cn, ci];
      }

      function drawCard(x, y, n, gy, edgeColor = undefined) {
        if (y < -5 || y > 105) {
          return;
        }
        const ec =
          edgeColor != null ? edgeColor : gy === 0 ? "black" : "light_black";
        color(ec);
        box(x, y, 9, 10);
        color("white");
        box(x, y, 7, 8);
        const nc = gy === 0 ? "black" : "light_black";
        color(nc);
        if (n === 10) {
          char("a", x, y);
        } else {
          text(numChars[n], x, y);
        }
      }

      function calcPlayerCardPos(p) {
        return vec(calcCardX(p.x), (p.y + 1) * 11);
      }

      function calcEnemyCardPos(p) {
        return vec(calcCardX(p.x), (p.y + 1) * -11);
      }

      function calcPlacedCardX(i) {
        return 50 + (i - 0.5) * 25;
      }

      function calcCardX(i) {
        return 50.5 + (i - cardColumnCount / 2 + 0.5) * cardIntervalX;
      }

      function movePos(p, tp, ratio) {
        p.add(vec(tp).sub(p).mul(ratio));
        if (p.distanceTo(tp) < 1) {
          p.set(tp);
        }
      }
    }
    window.update = update;
  },
  cnodes() {
    title = "C NODES";

    description = `
    [Tap] Cut
    `;

    characters = [];

    options = {
      theme: "shape",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 6,
    };

    /** @type {{pos: Vector, vel: Vector, color: "black" | "red" | "blue"}[]} */
    let nodes;
    let nextNodeDist;
    /** @type {{node1: any, node2: any, length: number}[]} */
    let lines;
    let maxY;
    let scr;
    let pressedScr;
    let multiplier = 1;
    const fixedY = 20;

    function update() {
      if (!ticks) {
        nodes = [];
        nextNodeDist = 0;
        lines = [];
        scr = 0;
        pressedScr = 0;
      }
      color("light_red");
      rect(0, 0, 100, fixedY);
      color("light_black");
      if (input.isJustPressed && input.pos.y > fixedY) {
        play("hit");
        box(input.pos, 7);
        multiplier = 1;
        pressedScr = 1;
      }
      scr = difficulty * 0.03 + pressedScr;
      pressedScr *= 0.7;
      if (maxY < fixedY + 9) {
        scr += (fixedY + 9 - maxY) * 0.1;
      }
      nextNodeDist -= scr;
      if (nextNodeDist < 0) {
        let nn = { pos: vec(rnd(10, 90), 0), vel: vec(), color: "black" };
        nodes.forEach((n) => {
          if (
            n.color === "black" &&
            abs(nn.pos.x - n.pos.x) / 2 + abs(nn.pos.y - n.pos.y) < 30 &&
            rnd() < 0.7
          ) {
            lines.push({
              node1: nn,
              node2: n,
              length: nn.pos.distanceTo(n.pos),
            });
          }
        });
        // @ts-ignore
        nodes.push(nn);
        play("laser");
        nextNodeDist = 4;
      }
      color("black");
      remove(lines, (l) => {
        const d = l.node1.pos.distanceTo(l.node2.pos) - l.length;
        const a = l.node1.pos.angleTo(l.node2.pos);
        l.node1.vel.addWithAngle(a, d * 0.02);
        l.node2.vel.addWithAngle(a, -d * 0.02);
        if (line(l.node1.pos, l.node2.pos, 2).isColliding.rect.light_black) {
          play("select");
          return true;
        }
        return l.node1.pos.y > 100 && l.node2.pos.y > 100;
      });
      maxY = 0;
      remove(nodes, (n) => {
        n.pos.y += scr;
        if (maxY < n.pos.y) {
          maxY = n.pos.y;
        }
        if (n.pos.y > fixedY) {
          if (n.color === "black") {
            n.color = "blue";
            checkRedNodes();
          }
          n.pos.add(n.vel);
          n.vel.y += 0.03;
          n.vel.mul(0.95);
        } else {
          n.vel.set();
        }
        color(n.color);
        box(n.pos, 5);
        if (n.pos.y > 100 && n.color === "red") {
          play("explosion");
          color("red");
          text("X", n.pos.x, 95);
          end();
        }
        if (n.pos.y > 140) {
          play("powerUp");
          addScore(multiplier, n.pos.x - 1, 99);
          if (multiplier < 64) {
            multiplier *= 2;
          }
          return true;
        }
      });
      if (input.isPressed) {
        checkRedNodes();
      }

      function checkRedNodes() {
        nodes.forEach((n) => {
          if (n.color === "red") {
            n.color = "blue";
          }
        });
        for (let i = 0; i < 9; i++) {
          let isAddingRed = false;
          lines.forEach((l) => {
            if (
              l.node1.color === "black" ||
              l.node1.color === "red" ||
              l.node2.color === "black" ||
              l.node2.color === "red"
            ) {
              if (l.node1.color === "blue") {
                l.node1.color = "red";
                isAddingRed = true;
              }
              if (l.node2.color === "blue") {
                l.node2.color = "red";
                isAddingRed = true;
              }
            }
          });
          if (!isAddingRed) {
            break;
          }
        }
      }
    }
    window.update = update;
  },
  crossline() {
    title = "CROSS LINE";

    description = `
    [Tap]
     Connect line
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 1,
    };

    /** @type {{pos: Vector, vy: number}[]} */
    let points;
    let nextPointDist;
    let selectedPoint;
    let pointMaxY;
    let pointCount;
    /** @type {{from: Vector, to: Vector, fromVy: number, toVy: number, addedCount: number}[]} */
    let lines;

    function update() {
      if (!ticks) {
        points = [{ pos: vec(70, 1), vy: 1 }];
        nextPointDist = 0;
        selectedPoint = points[0];
        pointMaxY = 0;
        pointCount = 0;
        lines = [
          {
            from: vec(30, 99),
            to: vec(70, 1),
            fromVy: -1,
            toVy: 1,
            addedCount: 2,
          },
        ];
      }
      let scr = sqrt(difficulty) * 0.03;
      if (pointMaxY < 40) {
        scr += (40 - pointMaxY) * 0.1;
      }
      nextPointDist -= scr;
      while (nextPointDist < 0) {
        const vy = pointCount % 2 === 0 ? -1 : 1;
        let pc = floor(pointCount / 2) % 7;
        points.push({
          pos: vec(
            pc == 3 ? rnd(10, 30) : pc === 6 ? rnd(70, 90) : rnd(10, 90),
            vy > 0 ? -nextPointDist - 19 : 119 + nextPointDist
          ),
          vy,
        });
        nextPointDist += 4;
        pointCount++;
      }
      color("light_red");
      if (input.isJustPressed) {
        box(input.pos, 5);
      }
      pointMaxY = 0;
      let isSelected = false;
      remove(points, (p) => {
        if (p.pos.x > 99) {
          return true;
        }
        p.pos.y += scr * p.vy;
        color("transparent");
        const c = box(p.pos, 4).isColliding.rect;
        if (p !== selectedPoint && !isSelected && c.light_red) {
          play("select");
          isSelected = true;
          if (selectedPoint == null) {
            selectedPoint = p;
          } else {
            color("red");
            const a = p.pos.angleTo(selectedPoint.pos);
            line(p.pos, selectedPoint.pos);
            lines.forEach((l) => {
              l.addedCount--;
            });
            lines.push({
              from: vec(selectedPoint.pos),
              to: vec(p.pos),
              fromVy: selectedPoint.vy,
              toVy: p.vy,
              addedCount: 2,
            });
            selectedPoint.pos.x = 999;
            selectedPoint = p;
          }
        }
        const my = p.vy > 0 ? p.pos.y : 100 - p.pos.y;
        if (my > pointMaxY) {
          pointMaxY = my;
        }
      });
      let multiplier = 1;
      remove(lines, (l) => {
        l.from.y += scr * l.fromVy;
        l.to.y += scr * l.toVy;
        color("black");
        if (line(l.from, l.to).isColliding.rect.red) {
          if (l.addedCount <= 0) {
            addLineParticle(l.from, l.to);
            addScore(multiplier, l.from.add(l.to).div(2));
            if (multiplier === 1) {
              play("powerUp");
              const ll = lines[lines.length - 1];
              color("red");
              addLineParticle(ll.from, ll.to);
            }
            multiplier *= 2;
            return true;
          }
        }
        color(l.fromVy > 0 ? "light_blue" : "light_cyan");
        box(l.from, 3);
        color(l.toVy > 0 ? "light_blue" : "light_cyan");
        box(l.to, 3);
        color("red");
        if (l.from.y < 0 || l.from.y > 99) {
          play("explosion");
          text("X", l.from);
          end();
        }
        if (l.to.y < 0 || l.to.y > 99) {
          play("explosion");
          text("X", l.to);
          end();
        }
      });
      points.forEach((p) => {
        color(selectedPoint === p ? "purple" : p.vy > 0 ? "blue" : "cyan");
        box(p.pos, 4);
      });

      function addLineParticle(from, to) {
        const d = from.distanceTo(to);
        let p = vec(from);
        let o = vec(7).rotate(from.angleTo(to));
        times(floor(d / 7), () => {
          particle(p, 5, 0.5);
          p.add(o);
        });
      }
    }
    window.update = update;
  },
  findastar() {
    title = "FIND A STAR";

    description = `
    [Tap] Open
    `;

    characters = [
      `
     lll
    l   l
    l   l
    lllll
    l l l
    lllll
    `,
      `
     lll
    l  l
    l l
    lllll
    l   l
    lllll
    `,
      `
      ll
    l ll l
     llll
     llll
     l  l
    l    l
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 9,
    };

    const boxCount = 16;
    const boxLeftX = 5;
    /** @type { {y: number, sx: number, isOpened: boolean[]}[] } */
    let boxLines;
    let boxLineAddDist;
    /** @type { {pos: Vector, vy: number, angle: number, score: number}[] } */
    let stars;
    let pvy;

    function update() {
      if (!ticks) {
        boxLines = [];
        boxLineAddDist = 0;
        stars = [];
        pvy = 0;
      }
      const ibx = floor((input.pos.x - boxLeftX + 3) / 6);
      if (input.isJustPressed && ibx >= 0 && ibx < boxCount) {
        play("laser");
        color("blue");
        rect(boxLeftX + ibx * 6, 0, 1, 99);
        pvy += 2;
      }
      const scr = difficulty * 0.06 + pvy;
      pvy *= 0.07;
      boxLineAddDist -= scr;
      if (boxLineAddDist < 0) {
        play("select");
        boxLines.push({
          y: -3,
          sx: rndi(boxCount),
          isOpened: times(boxCount, () => false),
        });
        boxLineAddDist += 5 + 5 / difficulty;
      }
      let lc = 0;
      let ml = 1;
      boxLines = boxLines.filter((l) => {
        lc++;
        if (l.y < 9) {
          l.y += (9 - l.y) * 0.2;
        } else if (input.isJustPressed && ibx >= 0 && ibx < boxCount) {
          if (ibx === l.sx) {
            play("coin");
            stars.push({
              pos: vec(boxLeftX + ibx * 6, l.y),
              vy: 1,
              angle: 0,
              score: lc * lc * ml,
            });
            ml++;
            return false;
          } else if (ibx > l.sx) {
            for (let i = ibx; i < boxCount; i++) {
              l.isOpened[i] = true;
            }
          } else {
            for (let i = 0; i <= ibx; i++) {
              l.isOpened[i] = true;
            }
          }
        }
        l.y += scr;
        for (let i = 0; i < boxCount; i++) {
          color(l.isOpened[i] ? "light_blue" : "blue");
          char(l.isOpened[i] ? "b" : "a", boxLeftX + i * 6, l.y);
        }
        if (l.y > 97) {
          play("explosion");
          end();
        }
        return true;
      });
      if (boxLines.length === 0) {
        boxLineAddDist = 0;
      }
      color("yellow");
      stars = stars.filter((s) => {
        char("c", s.pos, { scale: { x: cos(s.angle), y: 1 } });
        s.pos.y += s.vy;
        s.vy *= 0.9;
        s.angle += 0.2;
        if (s.angle > PI * 2) {
          play("powerUp");
          addScore(s.score, s.pos);
          return false;
        }
        return true;
      });
    }
    window.update = update;
  },
  forfour() {
    title = "FORFOUR";

    description = `
    [Tap] Roll
    `;

    characters = [
      `
     llll
    llllll
    ll  ll
    ll  ll
    llllll
     llll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    let circles;
    let tmpCircles;
    let flying;
    let flyingColor;
    let flyingAngle;
    let flyingCount;

    function update() {
      const circleCount = 13;
      const circlesOffset = vec(12, 18);
      const cc = floor(circleCount / 2);
      /** @type {Color[]} */
      const colors = ["black", "red", "green", "blue", "yellow"];
      /** @type {Color[]} */
      const lightColors = [
        "light_black",
        "light_red",
        "light_green",
        "light_blue",
        "light_yellow",
      ];
      if (!ticks) {
        circles = times(circleCount, () => times(circleCount, () => -1));
        tmpCircles = times(circleCount, () => times(circleCount, () => -1));
        circles[cc][cc] = 0;
        for (let i = cc + 1; i < circleCount - 1; i++) {
          circles[i][cc] = rndi(1, 5);
        }
        flying = vec();
        flyingCount = -999;
      }
      if (flyingCount < -900) {
        flyingCount = 60 / difficulty;
        flyingAngle = rndi(4);
        flyingColor = rndi(1, 5);
        let sz = checkSize();
        if (rnd() < sqrt(sz) * 0.1) {
          flyingColor = 0;
          sz = ceil(sz * 0.7);
        }
        const min = cc - sz + 1;
        const max = cc + sz - 1;
        switch (flyingAngle) {
          case 0:
            flying.set(-1, rndi(min, max + 1));
            break;
          case 1:
            flying.set(rndi(min, max + 1), -1);
            break;
          case 2:
            flying.set(circleCount, rndi(min, max + 1));
            break;
          case 3:
            flying.set(rndi(min, max + 1), circleCount);
            break;
        }
        flying.set(flying.x * 6 + circlesOffset.x, flying.y * 6 + circlesOffset.y);
      }
      flyingCount--;
      color(lightColors[flyingColor]);
      if (flyingAngle % 2 === 0) {
        rect(0, flying.y - 1, 99, 2);
      } else {
        rect(flying.x - 1, 0, 2, 99);
      }
      if (flyingCount < 0) {
        flying.addWithAngle((flyingAngle * PI) / 2, difficulty);
        const c = vec(
          round((flying.x - circlesOffset.x) / 6),
          round((flying.y - circlesOffset.y) / 6)
        );
        if (c.isInRect(0, 0, circleCount, circleCount) && circles[c.x][c.y] >= 0) {
          if (flyingColor === 0) {
            flyingColor = circles[c.x][c.y];
            if (flyingColor === 0) {
              flyingColor = rndi(1, 5);
            }
          }
          for (let i = 0; i < 99; i++) {
            c.addWithAngle((flyingAngle * PI) / 2 + PI, 1);
            c.round();
            if (!c.isInRect(0, 0, circleCount, circleCount)) {
              play("explosion");
              color("red");
              text("X", circlesOffset.x + c.x * 6, circlesOffset.y + c.y * 6);
              end();
              break;
            }
            if (circles[c.x][c.y] < 0) {
              play("laser");
              circles[c.x][c.y] = flyingColor;
              flyingCount = -999;
              const [ic, cnt] = checkConnection(c, flyingColor);
              if (cnt >= 4) {
                play("coin");
                let dcc = 0;
                for (let y = 0; y < circleCount; y++) {
                  for (let x = 0; x < circleCount; x++) {
                    if (ic[x][y]) {
                      color(colors[circles[x][y]]);
                      particle(
                        circlesOffset.x + x * 6,
                        circlesOffset.y + y * 6,
                        4,
                        1
                      );
                      circles[x][y] = -1;
                      dcc++;
                    }
                  }
                }
                const [icc, _] = checkConnection(vec(cc, cc));
                for (let y = 0; y < circleCount; y++) {
                  for (let x = 0; x < circleCount; x++) {
                    if (!icc[x][y] && circles[x][y] > 0) {
                      color(lightColors[circles[x][y]]);
                      particle(
                        circlesOffset.x + x * 6,
                        circlesOffset.y + y * 6,
                        4,
                        1
                      );
                      circles[x][y] = -1;
                      dcc++;
                    }
                  }
                }
                dcc -= 3;
                addScore(dcc * dcc, flying);
              }
              break;
            }
          }
        }
      }
      if (!flying.isInRect(-3, -3, 103, 103)) {
        flyingCount = -999;
      }
      color(colors[flyingColor]);
      char("a", flying);
      if (input.isJustPressed) {
        play("select");
        for (let y = 0; y < circleCount; y++) {
          for (let x = 0; x < circleCount; x++) {
            tmpCircles[x][y] = circles[x][y];
          }
        }
        for (let y = 0; y < circleCount; y++) {
          for (let x = 0; x < circleCount; x++) {
            circles[circleCount - 1 - y][x] = tmpCircles[x][y];
          }
        }
      }
      for (let y = 0; y < circleCount; y++) {
        for (let x = 0; x < circleCount; x++) {
          const c = circles[x][y];
          if (c >= 0) {
            color(colors[c]);
            char("a", circlesOffset.x + x * 6, circlesOffset.y + y * 6);
          }
        }
      }
      function checkConnection(pos, cl = -1) {
        let c = 1;
        const ic = times(circleCount, () => times(circleCount, () => false));
        ic[pos.x][pos.y] = true;
        for (let i = 0; i < 9; i++) {
          const pc = c;
          for (let y = 0; y < circleCount - 1; y++) {
            for (let x = 0; x < circleCount - 1; x++) {
              if (!ic[x][y]) {
                continue;
              }
              if (
                ((cl > 0 && circles[x + 1][y] === cl) ||
                  (cl < 0 && circles[x + 1][y] >= 0)) &&
                !ic[x + 1][y]
              ) {
                ic[x + 1][y] = true;
                c++;
              }
              if (
                ((cl > 0 && circles[x][y + 1] === cl) ||
                  (cl < 0 && circles[x][y + 1] >= 0)) &&
                !ic[x][y + 1]
              ) {
                ic[x][y + 1] = true;
                c++;
              }
            }
          }
          for (let y = circleCount - 1; y > 0; y--) {
            for (let x = circleCount - 1; x > 0; x--) {
              if (!ic[x][y]) {
                continue;
              }
              if (
                ((cl > 0 && circles[x - 1][y] === cl) ||
                  (cl < 0 && circles[x - 1][y] >= 0)) &&
                !ic[x - 1][y]
              ) {
                ic[x - 1][y] = true;
                c++;
              }
              if (
                ((cl > 0 && circles[x][y - 1] === cl) ||
                  (cl < 0 && circles[x][y - 1] >= 0)) &&
                !ic[x][y - 1]
              ) {
                ic[x][y - 1] = true;
                c++;
              }
            }
          }
          if (pc === c) {
            break;
          }
        }
        return [ic, c];
      }
      function checkSize() {
        let minX = circleCount - 1,
          maxX = 0;
        let minY = circleCount - 1,
          maxY = 0;
        for (let y = 0; y < circleCount; y++) {
          for (let x = 0; x < circleCount; x++) {
            if (circles[x][y] >= 0) {
              if (minX > x) {
                minX = x;
              }
              if (maxX < x) {
                maxX = x;
              }
              if (minY > y) {
                minY = y;
              }
              if (maxY < y) {
                maxY = y;
              }
            }
          }
        }
        minX = cc - minX + 1;
        maxX = maxX - cc + 1;
        minY = cc - minY + 1;
        maxY = maxY - cc + 1;
        return Math.max(minX, maxX, minY, maxY);
      }
    }
    window.update = update;
  },
  hexmin() {
    title = "HEXMIN";

    description = `
    [Tap] Roll
    `;

    characters = [];

    options = {
      theme: "shape",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 70,
    };

    /** @type {{value: number}[]} */
    let lanes;
    let laneChangeTicks;
    let nextLaneAddingCount;
    let arrowAngle;
    let multiplier;
    const ss = [4, 6, 8, 10, 10, 10];
    const rs = [49, 42, 33, 22, 11];

    function update() {
      if (!ticks) {
        lanes = times(6, () => {
          return { value: 0 };
        });
        laneChangeTicks = 0;
        nextLaneAddingCount = 0;
        arrowAngle = 0;
        multiplier = 1;
      }
      if (input.isJustPressed) {
        play("laser");
        arrowAngle = wrap(arrowAngle + 1, 0, 6);
        multiplier = ceil(multiplier * 0.9) - 1;
        if (multiplier < 1) {
          multiplier = 1;
        }
      }
      const p = vec();
      for (let i = 0; i < 6; i++) {
        const oa = wrap(i - arrowAngle, 0, 6);
        p.set(50, 50).addWithAngle((i * PI) / 3, rs[4]);
        color(oa === 0 || oa === 2 ? "red" : "light_black");
        drawHex(p, ss[4] / 2);
      }
      laneChangeTicks--;
      if (laneChangeTicks < 0) {
        for (let i = 0; i < 6; i++) {
          let l = lanes[i];
          if (l.value > 0) {
            play("hit");
            l.value++;
            if (l.value > 4) {
              play("explosion");
              end();
            }
          }
        }
        nextLaneAddingCount--;
        if (nextLaneAddingCount < 0) {
          let li = rndi(6);
          for (let i = 0; i < 6; i++) {
            const l = lanes[li];
            if (l.value === 0) {
              l.value = 1;
              break;
            }
            li = wrap(li + 1, 0, 6);
          }
          nextLaneAddingCount = floor(rnd(1 + 3 / difficulty));
        }
        laneChangeTicks += 30 / sqrt(difficulty);
      }
      lanes.forEach((l, j) => {
        for (let i = 0; i < 5; i++) {
          if (l.value <= i) {
            break;
          }
          p.set(50, 50).addWithAngle((j * PI) / 3, rs[i]);
          color(i < 3 ? "green" : "blue");
          drawHex(p, ss[i] / 2);
        }
        if (l.value === 4) {
          const oa = wrap(j - arrowAngle, 0, 6);
          if (oa === 0 || oa === 2) {
            play("coin");
            addScore(multiplier, 50, 50);
            multiplier += 6;
            l.value = 0;
          }
        }
      });
      color("black");
      text(`x${multiplier}`, 3, 9);

      function drawHex(cp, s) {
        const p1 = vec();
        const p2 = vec();
        p1.set(cp).addWithAngle((5.5 * PI) / 3, s);
        for (let i = 0; i < 6; i++) {
          p2.set(p1);
          p1.set(cp).addWithAngle(((i + 0.5) * PI) / 3, s);
          line(p1, p2, 2);
        }
      }
    }
    window.update = update;
  },
  hitblowup() {
    title = "HIT BLOW UP";

    description = `
    [Tap]
     Select color
    `;

    characters = [
      `
     ll
    llll
    llll
     ll
    `,
      `
     ll
    l  l
    l  l
     ll
    `,
    ];

    options = {
      isPlayingBgm: true,
      seed: 4,
    };

    let isGoingNextStage;
    let stageCount;
    let loopCount;
    /** @type { number[] } */
    let selectorBase;
    /** @type { number[] } */
    let selector;
    let selectorY;
    /** @type { number[] } */
    let target;
    /** @type { number[] } */
    let current;
    let currentIndex;
    /** @type { { colors: number[], hit: number, blow: number}[] } */
    let hist;
    let hitBlowTicks;
    let nextStageTicks;
    let hitCount;
    let blowCount;
    /** @type { Color[] } */
    const colors = ["red", "green", "blue", "yellow", "cyan", "purple"];

    function update() {
      if (!ticks) {
        isGoingNextStage = true;
        stageCount = 0;
      }
      if (isGoingNextStage) {
        loopCount = floor(stageCount / 6);
        const s = stageCount % 6;
        if (s === 0) {
          selectorBase = times(6, (i) => i);
          times(99, () => {
            const n1 = rndi(6);
            const n2 = rndi(6);
            const t = selectorBase[n1];
            selectorBase[n1] = selectorBase[n2];
            selectorBase[n2] = t;
          });
        }
        let sc = 3 + floor((s + 1) / 2);
        selector = times(sc, (i) => selectorBase[i]);
        let tc = 2 + floor(s / 2);
        target = times(sc, (i) => selector[i]);
        times(99, () => {
          const n1 = rndi(selector.length);
          const n2 = rndi(selector.length);
          const t = target[n1];
          target[n1] = target[n2];
          target[n2] = t;
        });
        target.splice(tc);
        hist = [];
        selectorY = 90;
        isGoingNextStage = false;
        current = times(target.length, () => -1);
        currentIndex = 0;
        hitBlowTicks = -1;
        nextStageTicks = -1;
      }
      if (nextStageTicks < 0) {
        selectorY -=
          (pow(2, loopCount) / (target.length * target.length + selector.length)) *
          0.05;
      }
      color("light_black");
      rect(0, selectorY, 99, 99 - selectorY);
      let sx = 50 - ((selector.length - 1) / 2) * 10;
      selector.forEach((s) => {
        color(colors[s]);
        char("a", sx, selectorY + 3);
        sx += 10;
      });
      if (nextStageTicks < 0 && input.isJustPressed) {
        const i = floor((input.pos.x - 50) / 10 + selector.length / 2);
        if (i >= 0 && i < selector.length) {
          play("select");
          current[currentIndex] = selector[i];
          currentIndex++;
          if (currentIndex === target.length) {
            let hit = 0;
            let blow = 0;
            target.forEach((t, i) => {
              if (t === current[i]) {
                hit++;
              } else if (current.indexOf(t) > -1) {
                blow++;
              }
            });
            hist.push({ colors: current, hit, blow });
            hitBlowTicks = 60;
            current = times(target.length, () => -1);
            currentIndex = 0;
            if (hit === target.length) {
              addScore(
                (selectorY - hist.length * 6) * (loopCount + 1),
                70,
                (selectorY - hist.length * 6) / 2 + 9
              );
              nextStageTicks = 60;
            }
            hitCount = hit;
            blowCount = blow;
          }
        }
      }
      let hy = selectorY - 3;
      hist.forEach((hs) => {
        let hx = 50 - ((target.length - 1) / 2) * 7;
        hs.colors.forEach((h) => {
          color(colors[h]);
          char("a", hx, hy);
          hx += 7;
        });
        color("black");
        text(`${hs.hit}`, 3, hy);
        text(`${hs.blow}`, 96, hy);
        hy -= 6;
      });
      hitBlowTicks--;
      if (hitBlowTicks > 0) {
        text("HIT", 10, hy + 6);
        text("BLOW", 70, hy + 6);
        if (hitBlowTicks % 10 === 0) {
          if (hitCount > 0) {
            play("powerUp");
            hitCount--;
          } else if (blowCount > 0) {
            play("coin");
            blowCount--;
          }
        }
      }
      nextStageTicks--;
      if (nextStageTicks >= 0) {
        color("black");
        rect(50, 0, 1, hy + 3);
        rect(48, 0, 5, 1);
        rect(48, hy + 2, 5, 1);
        drawAnswer();
        if (nextStageTicks === 0) {
          stageCount++;
          isGoingNextStage = true;
        }
        return;
      }
      let cx = 50 - ((target.length - 1) / 2) * 7;
      current.forEach((c) => {
        if (c < 0) {
          color("light_black");
          char("b", cx, hy);
        } else {
          color(colors[c]);
          char("a", cx, hy);
        }
        cx += 7;
      });
      if (nextStageTicks < 0 && hy < 3) {
        play("lucky");
        drawAnswer();
        end();
      }

      function drawAnswer() {
        let tx = 50 - ((target.length - 1) / 2) * 7;
        target.forEach((t) => {
          color(colors[t]);
          char("a", tx, selectorY + 8);
          tx += 7;
        });
      }
    }
    window.update = update;
  },
  makemaze() {
    title = "MAKE MAZE";

    description = `
    [Tap][Slide]
     Add/Remove wall
    `;

    characters = [
      `
    llll l
    llll l

    ll lll
    ll lll

    `,
      `
      ll
      lll
    llllll
    llllll
      lll
      ll
    `,
      `
      ll
     l ll
    l llll
    llllll
     llll
      ll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 30,
    };

    /** @type {boolean[][]} */
    let walls;
    let wallOfs;
    /** @type {boolean[][]} */
    let wallFills;
    let pwp;
    /**
     * @type {{
     * pos: Vector, angle: number, angleVel: number, scPos: Vector,
     * moveInterval: number, ticks: number, isAngry: boolean
     * }[]}
     */
    let enemies;
    let nextEnemyTicks;
    /** @type {Vector[]} */
    let golds;
    let goldMinY;
    let missScr;
    let multiplier;
    const wallSize = vec(16, 18);
    const angleOfs = [
      vec(1, 0),
      vec(1, 1),
      vec(0, 1),
      vec(-1, 1),
      vec(-1, 0),
      vec(-1, -1),
      vec(0, -1),
      vec(1, -1),
    ];

    function update() {
      if (!ticks) {
        walls = times(wallSize.x, (x) =>
          times(wallSize.y, (y) => {
            return (
              x === 0 ||
              x === 15 ||
              (y === 10 && (x === 1 || x === 14)) ||
              (y === 12 && x > 1 && x < 14) ||
              (y === 14 && (x < 7 || x > 8))
            );
          })
        );
        wallOfs = vec(5, -2);
        wallFills = times(wallSize.x, (x) => times(wallSize.y, (y) => false));
        pwp = vec();
        enemies = [];
        nextEnemyTicks = 0;
        golds = [];
        goldMinY = 99;
        missScr = 0;
        multiplier = 1;
      }
      let scr = 0.01 * sqrt(difficulty) + missScr;
      missScr *= 0.9;
      const gy = goldMinY * 6 + wallOfs.y;
      if (gy > 50) {
        scr += (gy - 50) * 0.02 * sqrt(difficulty);
      }
      wallOfs.y -= scr;
      enemies.forEach((e) => {
        e.scPos.y -= scr;
      });
      if (wallOfs.y < -2) {
        for (let y = 1; y < wallSize.y; y++) {
          for (let x = 0; x < wallSize.x; x++) {
            walls[x][y - 1] = walls[x][y];
          }
        }
        for (let x = 0; x < wallSize.x; x++) {
          walls[x][wallSize.y - 1] = x === 0 || x === 15;
        }
        golds.push(vec(rndi(1, wallSize.x - 1), wallSize.y - 1));
        wallOfs.y += 6;
        enemies.forEach((e) => {
          e.pos.y--;
        });
        golds.forEach((g) => {
          g.y--;
        });
        pwp.y--;
      }
      if (input.isPressed) {
        const wp = vec(input.pos)
          .sub(wallOfs.x - 3, wallOfs.y - 3)
          .div(6)
          .floor();
        if (
          wp.x > 0 &&
          wp.x < wallSize.x - 1 &&
          wp.y >= 0 &&
          wp.y < wallSize.y &&
          !wp.equals(pwp) &&
          !checkGold(wp)
        ) {
          play("select");
          walls[wp.x][wp.y] = !walls[wp.x][wp.y];
          pwp.set(wp);
        }
      } else {
        pwp.set();
      }
      color("light_purple");
      for (let y = 0; y < wallSize.y; y++) {
        for (let x = 0; x < wallSize.x; x++) {
          if (walls[x][y]) {
            char("a", wallOfs.x + x * 6, wallOfs.y + y * 6);
          }
        }
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        let x;
        for (let i = 0; i < 99; i++) {
          x = rndi(1, wallSize.x - 1);
          if (!walls[x][0]) {
            break;
          }
        }
        const pos = vec(x, 0);
        enemies.push({
          pos,
          angle: 2,
          angleVel: rndi(2) * 2 - 1,
          scPos: vec(wallOfs.x + pos.x * 6, wallOfs.y + pos.y * 6),
          moveInterval: ceil(60 / sqrt(difficulty)),
          ticks: 0,
          isAngry: false,
        });
        nextEnemyTicks = 150 / sqrt(difficulty);
      }
      remove(enemies, (e) => {
        e.ticks--;
        if (e.ticks < 0) {
          let pp = vec(e.pos);
          removeGold(e.pos);
          let isMoving = false;
          if (!checkDownExit(e.pos)) {
            e.isAngry = true;
            e.angle = 2;
            e.pos.y++;
            removeGold(e.pos);
            if (walls[e.pos.x][e.pos.y]) {
              play("powerUp");
              walls[e.pos.x][e.pos.y] = false;
            }
          } else {
            e.isAngry = false;
            for (let i = 0; i < 99; i++) {
              if (
                getWall(e.pos, e.angle) ||
                getWall(e.pos, e.angle + e.angleVel * 2) ||
                getWall(e.pos, e.angle + e.angleVel * 3) ||
                getWall(e.pos, e.angle + e.angleVel * 4) ||
                e.pos.y < 0 ||
                e.pos.y >= wallSize.y
              ) {
                break;
              }
              e.pos.add(angleOfs[e.angle]);
              removeGold(e.pos);
              isMoving = true;
            }
            if (e.pos.y < 0 || e.pos.y >= wallSize.y) {
              isMoving = true;
            }
            for (let i = 0; i < (isMoving ? 0 : 99); i++) {
              let a = wrap(e.angle + e.angleVel * 2, 0, 8);
              for (let j = 0; j < 4; j++) {
                if (!getWall(e.pos, a)) {
                  if (i > 0 && a !== e.angle) {
                    break;
                  }
                  e.pos.add(angleOfs[a]);
                  removeGold(e.pos);
                  e.angle = a;
                  break;
                }
                a = wrap(a - e.angleVel * 2, 0, 8);
              }
              if (a !== e.angle || e.pos.y < 0 || e.pos.y >= wallSize.y) {
                break;
              }
            }
          }
          if (pp.distanceTo(e.pos) > 1) {
            play("hit");
          }
          e.ticks = e.moveInterval;
        }
        e.scPos.add(
          vec(wallOfs.x + e.pos.x * 6, wallOfs.y + e.pos.y * 6)
            .sub(e.scPos)
            .mul(0.1)
        );
        color(e.isAngry ? "red" : e.angleVel < 0 ? "blue" : "purple");
        char("b", e.scPos, { rotation: wrap(e.angle / 2, 0, 4) });
        if (e.pos.y >= wallSize.y) {
          play("explosion");
          missScr++;
          if (multiplier > 1) {
            multiplier--;
          }
          addScore(-multiplier, e.scPos.x, 99);
          particle(e.scPos.x, 110, 19, 2, -PI / 2, -PI / 8);
        }
        return e.pos.y < 0 || e.pos.y >= wallSize.y;
      });
      goldMinY = 99;
      golds.forEach((g) => {
        walls[g.x][g.y] = false;
        const x = wallOfs.x + g.x * 6;
        const y = wallOfs.y + g.y * 6;
        color(y < 30 ? "red" : "yellow");
        char("c", x, y);
        if (g.y < goldMinY) {
          goldMinY = g.y;
        }
        if (y < 0) {
          play("lucky");
          text("X", x, 3);
          end();
        }
      });
    }

    function getWall(cp, ta) {
      const p = vec(cp).add(angleOfs[wrap(ta, 0, 8)]);
      if (p.y < 0 || p.y >= wallSize.y) {
        return false;
      }
      return walls[p.x][p.y];
    }

    function removeGold(p) {
      color("yellow");
      remove(golds, (g) => {
        if (p.equals(g)) {
          play("coin");
          addScore(multiplier, wallOfs.x + g.x * 6, wallOfs.y + g.y * 6);
          particle(wallOfs.x + g.x * 6, wallOfs.y + g.y * 6);
          multiplier++;
          return true;
        }
      });
    }

    function checkGold(p) {
      let exists = false;
      golds.forEach((g) => {
        if (p.equals(g)) {
          exists = true;
        }
      });
      return exists;
    }

    function checkDownExit(p) {
      for (let x = 1; x < wallSize.x - 1; x++) {
        for (let y = 0; y < wallSize.y; y++) {
          wallFills[x][y] = false;
        }
      }
      wallFills[p.x][p.y] = true;
      for (let i = 0; i < 9; i++) {
        for (let x = 1; x < wallSize.x - 1; x++) {
          for (let y = 1; y < wallSize.y; y++) {
            if (
              !walls[x][y] &&
              !wallFills[x][y] &&
              (wallFills[x - 1][y] || wallFills[x][y - 1])
            ) {
              if (y === wallSize.y - 1) {
                return true;
              }
              wallFills[x][y] = true;
            }
          }
        }
        for (let x = wallSize.x - 2; x > 0; x--) {
          for (let y = wallSize.y - 2; y >= 0; y--) {
            if (
              !walls[x][y] &&
              !wallFills[x][y] &&
              (wallFills[x + 1][y] || wallFills[x][y + 1])
            ) {
              wallFills[x][y] = true;
            }
          }
        }
      }
      return false;
    }
    window.update = update;
  },
  molen() {
    title = "MOLE N";

    description = `
    [Tap]
     Whack a number
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      isDrawingParticleFront: true,
      seed: 3,
    };

    /** @type {number[][]} */
    let numbers;
    let numbersY;
    let penaltyY;
    let currentNumbers;
    /** @type {{pos: Vector, value: number, removeTicks: number, score: number}[]} */
    let moles;
    let targetNumber;
    let nextTargetNumberCount;
    let nextMoleDist;
    let moleMoveTicks;
    let hitPos;
    let hitTicks;
    const numberCount = 9;
    const offsets = [vec(1, 0), vec(0, 1), vec(-1, 0), vec(0, -1)];

    function update() {
      if (!ticks) {
        numbers = times(numberCount, () => times(numberCount, () => rndi(10)));
        currentNumbers = times(numberCount, () => times(numberCount, () => 0));
        numbersY = 0;
        penaltyY = 0;
        targetNumber = 1;
        nextTargetNumberCount = 0;
        moles = [];
        nextMoleDist = 0;
        moleMoveTicks = 0;
        hitPos = vec();
        hitTicks = 0;
      }
      const scr = sqrt(difficulty) * 0.02 + penaltyY;
      penaltyY *= 0.9;
      numbersY += scr;
      if (numbersY > 0) {
        times(numberCount, (y) => {
          times(numberCount, (x) => {
            if (y < numberCount - 1) {
              numbers[x][numberCount - y - 1] = numbers[x][numberCount - y - 2];
            } else {
              numbers[x][0] = rndi(10);
            }
          });
        });
        moles.forEach((m) => {
          m.pos.y++;
        });
        hitPos.y++;
        numbersY -= 11;
      }
      if (input.isJustPressed) {
        play("laser");
        const p = vec(input.pos).sub(1, numbersY).div(11).floor();
        hitPos.set(p);
        hitTicks = 40;
        if (p.isInRect(0, 0, numberCount, numberCount)) {
          let isTargetRemoved = false;
          moles.forEach((m) => {
            if (m.removeTicks === 0 && m.pos.equals(p)) {
              if (m.value === targetNumber) {
                isTargetRemoved = true;
              } else {
                m.removeTicks = 60;
                m.score = -m.value;
                penaltyY += 1;
              }
            }
          });
          if (isTargetRemoved) {
            targetNumber = getRandomNumber();
            moles.forEach((m) => {
              m.removeTicks = 60;
              m.score = m.value;
            });
          }
          penaltyY += 1;
        }
      }
      if (moles.length === 0) {
        nextMoleDist = 0;
      }
      nextMoleDist -= scr;
      if (nextMoleDist < 0) {
        const pos = vec();
        for (let i = 0; i < 9; i++) {
          pos.x = rndi(numberCount);
          if (!existsMole(pos)) {
            nextTargetNumberCount--;
            let value;
            if (nextTargetNumberCount <= 0) {
              value = targetNumber;
              nextTargetNumberCount = rndi(4, 7);
            } else {
              value = getRandomNumber();
            }
            moles.push({ pos, value, removeTicks: 0, score: 0 });
            break;
          }
        }
        nextMoleDist += rnd(9, 12);
      }
      moleMoveTicks -= sqrt(sqrt(difficulty));
      if (moleMoveTicks < 0) {
        remove(moles, (m) => {
          if (m.removeTicks > 0) {
            return;
          }
          let w = rndi(4);
          const p = vec();
          for (let i = 0; i < 4; i++) {
            const o = offsets[w];
            p.set(m.pos).add(o);
            if (p.y > 0 && !existsMole(p)) {
              play("hit");
              m.pos.set(p);
              break;
            }
            w = wrap(w + 1, 0, 4);
          }
        });
        moleMoveTicks += 99;
      }
      remove(moles, (m) => {
        if (m.removeTicks > 0) {
          m.removeTicks -= sqrt(difficulty);
          if (m.removeTicks <= 0) {
            color("red");
            const p = vec(m.pos)
              .mul(11)
              .add(6, 6 + numbersY);
            if (m.score !== 0) {
              play(m.score > 0 ? "powerUp" : "coin");
              particle(p, 9, 2);
              addScore(m.score, p);
            }
            return true;
          }
        } else if (m.pos.y >= numberCount - 1) {
          m.removeTicks = 60;
          if (m.value === targetNumber) {
            play("explosion");
            moles.forEach((m) => {
              m.removeTicks = 60;
            });
            color("light_red");
            rect(m.pos.x * 11 + 1, m.pos.y * 11 + 1 + numbersY, 11, 11);
            end();
          }
        }
      });
      times(numberCount, (y) =>
        times(numberCount, (x) => {
          currentNumbers[x][y] = numbers[x][y];
        })
      );
      moles.forEach((m) => {
        let n =
          m.removeTicks > 0
            ? m.value + 10
            : wrap(currentNumbers[m.pos.x][m.pos.y] + m.value, 0, 10);
        currentNumbers[m.pos.x][m.pos.y] = n;
      });
      times(numberCount, (y) =>
        times(numberCount, (x) => {
          let n = currentNumbers[x][y];
          if (n >= 10) {
            n -= 10;
            color("red");
          } else {
            color(
              hitTicks > 0 && x === hitPos.x && y === hitPos.y ? "green" : "blue"
            );
          }
          text(`${n}`, x * 11 + 6, y * 11 + 6 + numbersY, {
            scale: { x: 2, y: 2 },
          });
        })
      );
      hitTicks -= sqrt(difficulty);
      color("white");
      rect(0, 0, 100, 7);
      rect(0, 93, 100, 7);
      color("black");
      text(`TARGET =`, 3, 96);
      color("red");
      text(`${targetNumber}`, 3 + 6 * 9, 96);

      function existsMole(p) {
        if (!p.isInRect(0, 0, numberCount, numberCount)) {
          return true;
        }
        let exists = false;
        moles.forEach((m) => {
          if (m.pos.equals(p)) {
            exists = true;
          }
        });
        return exists;
      }

      function getRandomNumber() {
        return rndi(1, clamp((sqrt(difficulty) - 1) * 5 + 2.5, 1, 10));
      }
    }
    window.update = update;
  },
  numberline() {
    title = "NUMBER LINE";

    description = `
    [Tap] Sum
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 60,
    };

    /** @type {{value: number, x: number, vx: number, line: any, isSummed: boolean}[]} */
    let numbers;
    /** @type {{nextTicks: number, line: any}[]} */
    let nextNumbers;
    /** @type {{y: number, ty: number, index: number}[]} */
    let lines;
    let summedTicks;

    function update() {
      if (!ticks) {
        lines = [
          { y: 12, ty: 12, index: 0 },
          { y: 94, ty: 94, index: 1 },
        ];
        numbers = [];
        nextNumbers = times(2, (i) => {
          return {
            nextTicks: 0,
            line: lines[i],
          };
        });
        summedTicks = -1;
      }
      lines.forEach((l) => {
        l.ty += (1 - l.index * 2) * difficulty * 0.01;
        l.y += (l.ty - l.y) * 0.2;
        if (l.index === 0 && l.y < 12) {
          play("coin");
          l.ty++;
          addScore(1);
        }
        if (l.index === 1 && l.y > 94) {
          l.ty--;
        }
        color(l.index === 0 ? "blue" : "red");
        rect(0, l.y, 100, 1);
      });
      if (lines[0].y >= lines[1].y) {
        play("lucky");
        end();
      }
      if (summedTicks < 0) {
        if (input.isJustPressed) {
          play("select");
          numbers.forEach((n) => {
            if (n.x > 3 && n.x < 97) {
              n.isSummed = true;
            }
          });
          summedTicks = 0;
        }
      } else {
        summedTicks++;
      }
      nextNumbers.forEach((nn) => {
        nn.nextTicks--;
        if (nn.nextTicks < 0) {
          numbers.push({
            value: rndi(1, 10),
            x: -3,
            vx: rnd(1, difficulty) * 0.7,
            line: nn.line,
            isSummed: false,
          });
          nn.nextTicks = rnd(10, 30) / difficulty;
        }
      });
      let sums = [0, 0];
      remove(numbers, (n) => {
        const l = n.line;
        if (n.isSummed) {
          if (summedTicks < 0) {
            return true;
          }
          for (let i = 0; i < numbers.length; i++) {
            const an = numbers[i];
            if (an === n) {
              break;
            }
            if (an.isSummed && an.line === n.line && abs(an.x - n.x) < 6) {
              an.value += n.value;
              return true;
            }
          }
          n.x += (50 - n.x) * 0.1;
          const x = l.index === 0 ? n.x : 100 - n.x;
          const y =
            l.y +
            l.index * 8 -
            4 +
            (summedTicks + (summedTicks > 0 ? 10 : 0)) *
              (1 - l.index * 2) *
              0.2 *
              sqrt(difficulty);
          color("black");
          text(`${n.value}`, x - (n.value > 9 ? 3 : 0), y);
          sums[l.index] = n.value;
          return;
        }
        n.x += n.vx;
        const x = l.index === 0 ? n.x : 100 - n.x;
        const y = l.y + l.index * 6 - 3;
        color(
          // @ts-ignore
          ["blue", "cyan", "green", "purple", "red"][floor((n.value - 1) / 2)]
        );
        text(`${n.value}`, x, y);
        return n.x > 103;
      });
      if (summedTicks > 60 / sqrt(difficulty)) {
        summedTicks = -1;
        let s = sums[0] - sums[1];
        if (s > 0) {
          play("powerUp");
        } else if (s < 0) {
          play("explosion");
        }
        addScore(s, 50, 50);
        lines[0].ty -= s * sqrt(difficulty);
        lines[1].ty += s * sqrt(difficulty);
      }
    }
    window.update = update;
  },
  pairsdrop() {
    title = "PAIRS DROP";

    description = `
    [Tap] Open
    `;

    characters = [
      `
    l  l
    l l l
    l l l
    l l l
    l  l
    `,
      `
    l l l
     l l
    l l l
     l l
    l l l
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 101,
    };

    /** @type {{pos: Vector, n: number, isOpen: boolean, vy: number}[]} */
    let cards;
    /** @type {Vector} */
    let nextCardPos;
    let scr;
    let openedCards;
    let openedTicks;
    let multiplier;

    function update() {
      if (!ticks) {
        cards = [];
        nextCardPos = vec(20, -6);
        scr = 0;
        openedCards = [];
        openedTicks = 0;
        multiplier = 1;
      }
      let minY = 99;
      let maxY = 0;
      openedTicks--;
      if (openedTicks === 0) {
        remove(openedCards, (c) => {
          c.isOpen = false;
          return true;
        });
      }
      let isOpening = false;
      remove(cards, (c) => {
        const cl = c.isOpen ? (openedTicks > 0 ? "green" : "cyan") : "blue";
        color(cl);
        rect(c.pos.x - 4, c.pos.y - 5, 9, 11);
        color("white");
        rect(c.pos.x - 3, c.pos.y - 4, 7, 9);
        color(cl);
        c.pos.y += scr + c.vy;
        if (c.vy > 0) {
          c.vy += 0.1;
        }
        if (c.isOpen) {
          if (c.n === 0) {
            text("A", c.pos);
          } else if (c.n < 9) {
            text(`${c.n + 1}`, c.pos);
          } else if (c.n === 9) {
            char("a", c.pos);
          } else {
            text(`${["J", "Q", "K"][c.n - 10]}`, c.pos);
          }
        } else {
          char("b", c.pos);
          if (
            c.vy === 0 &&
            input.isJustPressed &&
            abs(c.pos.x - input.pos.x) < 5 &&
            abs(c.pos.y - input.pos.y) < 6
          ) {
            play("hit");
            if (openedTicks >= 0) {
              remove(openedCards, (c) => {
                c.isOpen = false;
                return true;
              });
              openedTicks = 0;
            }
            isOpening = true;
            c.isOpen = true;
            openedCards.push(c);
          }
        }
        if (c.pos.y < minY) {
          minY = c.pos.y;
        }
        if (c.pos.y > maxY) {
          maxY = c.pos.y;
        }
        if (c.vy === 0 && c.pos.y > 95) {
          play("explosion");
          color("red");
          text("X", c.pos);
          end();
        }
        if (c.pos.y > 99) {
          play("coin");
          addScore(multiplier, c.pos);
          multiplier++;
          return true;
        }
      });
      if (openedTicks < 0 && openedCards.length === 2) {
        if (openedCards[0].n === openedCards[1].n) {
          play("powerUp");
          fallCards(openedCards[0]);
          fallCards(openedCards[1]);
          openedCards = [];
          multiplier = 1;
        } else {
          play("laser");
        }
        openedTicks = 60;
      }
      nextCardPos.y += scr;
      scr += (difficulty * 0.0015 - scr) * 0.2 + (isOpening ? 0.15 : 0);
      if (maxY < 50) {
        scr += (50 - maxY) * 0.01;
      }
      if (minY > -6) {
        addCards();
      }

      function fallCards(rc) {
        let p = rc.pos;
        cards.forEach((c) => {
          if (c.pos.x === p.x && c.pos.y >= p.y) {
            c.vy = 1;
          }
        });
      }

      function addCards() {
        let ns = times(26, (i) => i % 13);
        times(99, () => {
          let i1 = rndi(26);
          let i2 = rndi(26);
          let tn = ns[i1];
          ns[i1] = ns[i2];
          ns[i2] = tn;
        });
        ns.forEach((n) => {
          cards.push({ pos: vec(nextCardPos), n, isOpen: false, vy: 0 });
          nextCardPos.x += 10;
          if (nextCardPos.x > 80) {
            nextCardPos.x = 20;
            nextCardPos.y -= 12;
          }
        });
      }
    }
    window.update = update;
  },
  pfit() {
    title = "P FIT";

    description = `
    [Slide] Move
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 22,
    };

    /**
     * @type {{
     * pos: Vector, width: number, height: number, targetY: number,
     * type: "fix" | "move" | "end"
     * }[]}
     */
    let walls;
    let isAddingWall;
    let wallX;
    let matchTicks;
    let nextScore;
    let wallCount;
    let wallWidth;

    function update() {
      if (!ticks) {
        walls = [];
        isAddingWall = true;
        wallX = 0;
        matchTicks = 0;
        nextScore = 0;
      }
      if (isAddingWall) {
        wallCount = clamp(floor(6 * difficulty * rnd(0.5, 1)), 6, 20);
        wallWidth = 100 / (wallCount - 1);
        let h = rnd(22, 32);
        let hs = times(wallCount, () => {
          h += rnd(10, 50) / wallCount;
          return h;
        });
        times(99, () => {
          let i1 = rndi(wallCount);
          let i2 = rndi(wallCount);
          const t = hs[i1];
          hs[i1] = hs[i2];
          hs[i2] = t;
        });
        times(wallCount * 2, (i) => {
          walls.push({
            pos: vec(
              (i % wallCount) * wallWidth - wallWidth / 2,
              i < wallCount ? 75 : 225
            ),
            targetY: i < wallCount ? -25 : 125,
            width: wallWidth,
            height: i < wallCount ? hs[i] : hs[i - wallCount] - 99,
            type: i < wallCount ? "fix" : "move",
          });
        });
        wallX = -rnd(10, 90);
        for (let i = 0; i < 9; i++) {
          if (
            abs(
              wrap(
                wallX + input.pos.x,
                (-wallWidth * wallCount) / 2,
                (wallWidth * wallCount) / 2
              )
            ) > 20
          ) {
            break;
          }
          wallX = -rnd(10, 90);
        }
        nextScore = 300;
        isAddingWall = false;
      }
      if (matchTicks <= 30) {
        const wi = wrap(floor((input.pos.x - 5) / 10), 0, 11);
      }
      remove(walls, (w, i) => {
        w.pos.y += (w.targetY - w.pos.y) * 0.1;
        if (w.type === "end") {
          if (w.pos.y + (w.height > 0 ? w.height : 0) < 1) {
            return true;
          }
        } else {
          w.targetY += (w.type === "fix" ? 1 : -1) * difficulty * 0.02;
        }
        color(w.type === "move" && matchTicks < 30 ? "blue" : "green");
        const x =
          w.type === "move" && matchTicks <= 30
            ? wrap(w.pos.x + wallX + input.pos.x, -wallWidth, 100)
            : w.pos.x;
        if (
          rect(x, w.pos.y, ceil(w.width), w.height).isColliding.rect.green &&
          matchTicks < 30 &&
          w.type === "move"
        ) {
          color("red");
          text("x", x + wallWidth / 2, wrap(w.pos.y + w.height, -wallWidth, 100));
          color("blue");
          play("explosion");
          end();
        }
      });
      if (matchTicks > 30) {
        matchTicks++;
        if (matchTicks == 60) {
          walls.forEach((w) => {
            w.targetY = w.type === "fix" ? -100 : 0;
            w.type = "end";
          });
          isAddingWall = true;
          matchTicks = 0;
        }
      } else if (
        abs(
          wrap(
            wallX + input.pos.x,
            (-wallWidth * wallCount) / 2,
            (wallWidth * wallCount) / 2
          )
        ) < 3
      ) {
        matchTicks++;
        if (matchTicks > 30) {
          play("powerUp");
          walls.forEach((w) => {
            w.targetY = w.type === "fix" ? 1 : 99;
          });
          addScore(nextScore);
        }
      } else {
        matchTicks = 0;
      }
      color("black");
      text(`+${nextScore}`, 3, 10);
      if (matchTicks <= 30 && nextScore > 0) {
        nextScore--;
      }
    }
    window.update = update;
  },
  pileup() {
    title = "PILEUP";

    description = `
    [Slide] Move
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      seed: 3,
      isReplayEnabled: true,
      theme: "crt",
    };

    let board;
    let boxes;
    let boxAddTicks;
    let pp;

    function update() {
      if (ticks === 0) {
        boxes = [];
        boxAddTicks = 0;
        pp = vec();
        board = undefined;
      }
      if (board != null) {
        board.vy += difficulty * 0.1;
        board.p.y += board.vy;
        color("red");
        box(board.p, 20, 5);
        if (board.p.y > 99) {
          board = undefined;
          play("select");
          addScore(99 - pp.y, pp);
        }
      } else {
        board = {
          p: vec(rnd(99), 0),
          vy: 0,
        };
      }
      let by = 80;
      color("black");
      rect(0, 95, 99, 5);
      boxes = boxes.filter((b) => {
        if (b.isFixed) {
          if (b.p.y - 9 < by) {
            by = b.p.y - 9;
          }
        } else {
          b.p.y += difficulty;
        }
        color(b.isFixed ? "black" : "light_black");
        const bc = box(b.p, 7, 7);
        if (!b.isFixed) {
          if (bc.isColliding.rect.black) {
            b.isFixed = true;
          }
        }
        if (bc.isColliding.rect.red) {
          play("hit");
          return false;
        }
        return true;
      });
      color("green");
      pp.set(clamp(input.pos.x, 0, 99), by);
      if (box(pp, 7, 7).isColliding.rect.red || pp.y < 0) {
        play("lucky");
        end();
      }
      boxAddTicks--;
      if (boxAddTicks < 0) {
        boxes.push({
          p: vec(pp),
          isFixed: false,
        });
        boxAddTicks += 10 / difficulty;
      }
    }
    window.update = update;
  },
  sumten() {
    title = "SUM TEN";

    description = `
    [Tap] Forward
    `;

    characters = [];

    options = {
      viewSize: { x: 150, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 8,
    };

    /** @type {{v: number, isFilled: boolean}[][]} */
    let grid;
    let gridPos;
    /** @type {{pos: Vector, angle: number, ticks: 0}} */
    let cursor;
    /** @type {number[][]} */
    let numbers;
    let showingSumTicks;
    const gridCount = 10;
    const gridSize = 11;
    const angleOfs = [vec(-1, 0), vec(0, -1)];

    function update() {
      if (!ticks) {
        grid = times(gridCount, (x) =>
          times(gridCount, (y) => {
            const iw = x > 6 || (x > 0 && y !== 6);
            return { v: iw ? undefined : rndi(1, 10), isFilled: iw };
          })
        );
        [6, 5, 8, 1, 7, 3].forEach((v, i) => {
          grid[1 + i][6].v = v;
        });
        gridPos = vec(100, 0);
        cursor = { pos: vec(7, 6), angle: 0, ticks: 0 };
        numbers = [[]];
        showingSumTicks = 0;
      }
      const np = vec();
      cursor.ticks++;
      if (cursor.ticks >= 30) {
        const pa = cursor.angle;
        cursor.angle = wrap(cursor.angle + 1, 0, 2);
        np.set(cursor.pos).add(angleOfs[cursor.angle]);
        if (grid[np.x][np.y].v == null) {
          cursor.angle = pa;
        }
        cursor.ticks = 0;
      }
      np.set(cursor.pos).add(angleOfs[cursor.angle]);
      times(gridCount, (x) =>
        times(gridCount, (y) => {
          const g = grid[x][y];
          const c =
            x === cursor.pos.x && y === cursor.pos.y
              ? "cyan"
              : x === np.x && y === np.y
              ? "red"
              : "blue";
          color(c);
          const rx = gridPos.x - x * gridSize;
          const ry = gridPos.y + y * gridSize + 1;
          rect(rx, ry, gridSize - 1, gridSize - 1);
          color("white");
          if (!g.isFilled) {
            rect(rx + 1, ry + 1, gridSize - 3, gridSize - 3);
            color(c);
          }
          if (g.v != null) {
            text(
              `${g.v}`,
              round(gridPos.x - (x - 0.5) * gridSize) - 1,
              round(gridPos.y + (y + 0.5) * gridSize)
            );
          }
          if (c === "cyan" && (rx < 0 || ry > 91)) {
            play("explosion");
            end();
          }
        })
      );
      color("white");
      rect(0, 0, 100, 10);
      rect(100, 0, 50, 100);
      if (input.isJustPressed) {
        play("select");
        cursor.pos.set(np);
        grid[np.x][np.y].isFilled = true;
        cursor.ticks = 0;
        const ns = numbers[numbers.length - 1];
        ns.push(grid[np.x][np.y].v);
        let s = 0;
        ns.forEach((v) => {
          s += v;
        });
        if (s % 10 === 0) {
          play("powerUp");
          numbers.push([]);
          const sc = s / 10;
          addScore(sc * sc * 10, 133, 20 + ns.length * 8);
          if (showingSumTicks <= 0) {
            showingSumTicks = 60;
          }
        } else if (ns.length >= 10) {
          showingSumTicks = 60;
          while (numbers.length > 1) {
            numbers.shift();
          }
          play("explosion");
          end();
        }
        np.set(cursor.pos).add(angleOfs[cursor.angle]);
        if (grid[np.x][np.y].v == null) {
          cursor.angle = wrap(cursor.angle + 1, 0, 2);
        }
      }
      let sum = 0;
      let y = 12;
      color("black");
      numbers[0].forEach((n) => {
        text(`${n}`, 135, y);
        sum += n;
        y += 8;
      });
      if (sum > 0) {
        text("+)", 110, y - 8);
        rect(115, y - 5, 30, 1);
      }
      if (showingSumTicks > 0) {
        text(`${sum}`, 135 - 6, y);
        showingSumTicks--;
        if (showingSumTicks === 0) {
          numbers.shift();
          if (numbers.length > 1) {
            showingSumTicks = 60;
          }
        }
      }
      if (cursor.pos.x < 7) {
        gridPos.x -= (7 - cursor.pos.x) * 0.5;
      }
      if (cursor.pos.y < 6) {
        gridPos.y += (6 - cursor.pos.y) * 0.5;
      }
      const s = sqrt(difficulty) * 0.01;
      gridPos.sub(s, -s);
      if (gridPos.x <= 90) {
        for (let x = gridCount - 1; x >= 0; x--) {
          const wi = rndi(1, gridCount * 1.5);
          for (let y = 0; y < gridCount; y++) {
            if (x > 0) {
              grid[x][y] = grid[x - 1][y];
            } else {
              const isFilled = y === wi && !grid[x + 1][y - 1].isFilled;
              grid[x][y] = {
                v: isFilled ? undefined : rndi(1, 10),
                isFilled,
              };
            }
          }
        }
        gridPos.x += 10;
        cursor.pos.x++;
      }
      if (gridPos.y >= 10) {
        for (let y = gridCount - 1; y >= 0; y--) {
          const wi = rndi(1, gridCount * 1.5);
          for (let x = 0; x < gridCount; x++) {
            if (y > 0) {
              grid[x][y] = grid[x][y - 1];
            } else {
              const isFilled = x === wi && !grid[x - 1][y + 1].isFilled;
              grid[x][y] = {
                v: isFilled ? undefined : rndi(1, 10),
                isFilled,
              };
            }
          }
        }
        gridPos.y -= 10;
        cursor.pos.y++;
      }
    }
    window.update = update;
  },
  thanoi() {
    title = "T HANOI";

    description = `
    [Tap]
     Take/Place disk
    [Hold]
     Shorten rod
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 5,
    };

    /** @type {{disks: number[], height: number}[]} */
    let rods;
    let nextDiskTicks;
    let selectedRodIndex;
    let holdTicks;
    let multiplier;
    const barCount = 3;
    const diskWidth = 7;
    const diskHeight = 6;

    function update() {
      if (!ticks) {
        rods = times(barCount, (i) => {
          return { disks: [], height: 90 };
        });
        nextDiskTicks = 0;
        selectedRodIndex = -1;
        holdTicks = 0;
        multiplier = 1;
      }
      if (rods[0].disks.length === 0) {
        nextDiskTicks = 0;
      }
      nextDiskTicks--;
      if (nextDiskTicks < 0) {
        play("laser");
        rods[0].disks.unshift(rndi(1, 5));
        nextDiskTicks = (99 * sqrt(rods[0].disks.length)) / sqrt(difficulty);
      }
      if (input.isJustPressed) {
        const i = clamp(floor(input.pos.x / (100 / barCount)), 0, barCount);
        if (selectedRodIndex < 0) {
          if (rods[i].disks.length > 0) {
            play("select");
            selectedRodIndex = i;
          }
        } else {
          const fb = rods[selectedRodIndex];
          const tb = rods[i];
          const fp = fb.disks[fb.disks.length - 1];
          if (i === selectedRodIndex) {
            play("hit");
          } else if (tb.disks.length === 0 || i === 0) {
            play("coin");
            fb.disks.pop();
            tb.disks.push(fp);
          } else {
            const tp = tb.disks[tb.disks.length - 1];
            if (fp <= tp) {
              play("coin");
              fb.disks.pop();
              tb.disks.push(fp);
            } else {
              play("hit");
            }
          }
          selectedRodIndex = -1;
        }
      }
      if (input.isPressed) {
        holdTicks++;
        const i = clamp(floor(input.pos.x / (100 / barCount)), 0, barCount);
        if (i > 0) {
          const h = (holdTicks * holdTicks) / 10000;
          rods[i].height -= h;
          if (h > 0.5) {
            play("jump");
          }
        }
      } else {
        holdTicks = 0;
      }
      color("light_black");
      rect(0, 90, 100, 10);
      if (selectedRodIndex >= 0) {
        color("light_cyan");
        rect((selectedRodIndex * 100) / barCount, 0, 100 / barCount, 90);
      }
      rods.forEach((r, i) => {
        const x = ((i + 0.5) * 100) / barCount;
        r.height -= 0.01;
        if (r.height < r.disks.length * diskHeight) {
          if (i === 0) {
            play("explosion");
            end();
          } else {
            play("powerUp");
            const sc = r.disks.length * r.disks.length;
            addScore(sc * floor(multiplier), x, 90 - r.height);
            multiplier += sc / 100;
            r.disks = [];
            rods[0].height = clamp(
              rods[0].height + sc / 4 / sqrt(difficulty),
              0,
              90
            );
            r.height = 90;
            if (selectedRodIndex === i) {
              selectedRodIndex = -1;
            }
            holdTicks = 0;
          }
        }
        color(i === 0 ? "light_red" : "light_black");
        rect(x - 1, 90, 3, -r.height);
        let y = 90 - diskHeight / 2 + 1;
        r.disks.forEach((d, j) => {
          const w = d * diskWidth;
          if (i === selectedRodIndex && j === r.disks.length - 1) {
            color("cyan");
            box(x + 0.5, y, w, diskHeight - 1);
            color("red");
            box(x + 0.5, y, w - 2, diskHeight - 3);
          } else {
            color("red");
            box(x + 0.5, y, w, diskHeight - 1);
          }
          y -= diskHeight;
        });
      });
      color("black");
      text(`x${floor(multiplier)}`, 3, 9);
    }
    window.update = update;
  },
  vhwalls() {
    title = "VH WALLS";

    description = `
    [Tap] Place wall
    `;

    characters = [
      `
    ll
    ll
    ll
    ll
    ll
    ll
    `,
      `
    llllll
    llllll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 6,
    };

    /** @type {{pos: Vector, angle: number, isFixed: boolean}[]} */
    let walls;
    let nextWallAngle;
    /** @type {{pos: Vector, vel: Vector}} */
    let ball;
    /** @type {{pos: Vector, size: number, initTicks: number}} */
    let target;

    function update() {
      if (!ticks) {
        walls = [
          { pos: vec(1, 50), angle: 0, isFixed: true },
          { pos: vec(99, 50), angle: 0, isFixed: true },
          { pos: vec(50, 1), angle: 1, isFixed: true },
          { pos: vec(50, 99), angle: 1, isFixed: true },
        ];
        nextWallAngle = 0;
        ball = { pos: vec(50, 50), vel: vec(1, 1) };
        target = { pos: vec(50, 50), size: 0, initTicks: 0 };
        setTarget();
      }
      ball.pos.x += ball.vel.x * sqrt(difficulty);
      ball.pos.y += ball.vel.y * sqrt(difficulty);
      ball.pos.clamp(1, 99, 1, 99);
      color("green");
      box(ball.pos, 5);
      color(nextWallAngle === 0 ? "light_blue" : "light_cyan");
      char(addWithCharCode("a", nextWallAngle), 45, 6);
      if (input.isJustPressed && input.pos.isInRect(1, 1, 98, 98)) {
        play("select");
        walls.unshift({
          pos: vec(input.pos),
          angle: nextWallAngle,
          isFixed: false,
        });
        nextWallAngle = wrap(nextWallAngle + 1, 0, 2);
      }
      if (target.initTicks > 0) {
        color("purple");
        arc(target.pos, target.size);
        target.initTicks++;
        target.size += (5 - target.size) * 0.2;
        if (target.initTicks > 16) {
          target.initTicks = 0;
        }
      } else {
        color("red");
        const c = arc(target.pos, target.size).isColliding.rect;
        if (c.green) {
          play("coin");
          particle(target.pos, 20, 3);
          addScore(walls.length - 4, target.pos);
          setTarget();
        }
        target.size += 0.02 * difficulty;
      }
      remove(walls, (w) => {
        //@ts-ignore
        color(`${w.isFixed ? "light_" : ""}${w.angle === 0 ? "blue" : "cyan"}`);
        const wd = w.isFixed ? 100 : 20;
        const c = box(w.pos, w.angle === 0 ? 2 : wd, w.angle === 0 ? wd : 2)
          .isColliding.rect;
        if (!w.isFixed && (c.purple || c.blue || c.cyan)) {
          particle(w.pos);
          return true;
        }
        if (c.red) {
          play("explosion");
          color("purple");
          text("X", w.pos);
          if (w.angle === 0) {
            text("X", w.pos.x, target.pos.y);
          } else {
            text("X", target.pos.x, w.pos.y);
          }
          end();
        }
        if (c.green) {
          play("hit");
          if (w.angle === 0) {
            ball.vel.x *= -1;
            ball.pos.x = w.pos.x + ball.vel.x * 4;
          } else {
            ball.vel.y *= -1;
            ball.pos.y = w.pos.y + ball.vel.y * 4;
          }
        }
      });

      function setTarget() {
        target.size = 20;
        target.initTicks = 1;
        const p = vec(target.pos);
        for (let i = 0; i < 9; i++) {
          target.pos.set(rnd(20, 80), rnd(20, 80));
          if (target.pos.distanceTo(p) > 40) {
            break;
          }
        }
      }
    }
    window.update = update;
  },
  accelb() {
    title = "ACCEL B";

    description = `
    [Tap]  Fire
    [Hold] Accel
    `;

    characters = [
      `
    ll
     lllll
    `,
      `
       lll
     lllll
    llllll
       ll
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 20,
    };

    /** @type {{pos: Vector, vx: number}} */
    let player;
    /**
     * @type {{
     * pos: Vector, vel: Vector, target: Vector,
     * ticks: number, exTicks: number, smokeTicks: number,
     * }[]}
     */
    let playerMissiles;
    /**
     * @type {{
     * pos: Vector, vx: number, ma: number, fireTicks: number
     * }[]}
     */
    let enemies;
    let nextEnemyDist;
    /**
     * @type {{
     * pos: Vector, angle: number, va: number, speed: number, smokeTicks: number,
     * }[]}
     */
    let missiles;
    /** @type {{pos: Vector, vel: Vector, ticks: number, isEnemy: boolean}[]} */
    let smokes;
    /** @type {{pos: Vector, size: Vector}[]} */
    let forests;
    let multiplier;

    function update() {
      if (!ticks) {
        player = { pos: vec(20, 45), vx: 0 };
        playerMissiles = [];
        enemies = [];
        nextEnemyDist = 0;
        missiles = [];
        smokes = [];
        forests = times(7, (i) => {
          return { pos: vec(-99 - i * 40, 0), size: vec() };
        });
        multiplier = 1;
      }
      const scr = (player.pos.x - 20) * 0.1;
      color("yellow");
      rect(0, 90, 200, 10);
      color("green");
      forests.forEach((f) => {
        box(f.pos, f.size);
        f.pos.x -= scr;
        if (f.pos.x < -99) {
          f.pos.x += 300 + rnd(99);
          f.pos.y = rnd(90, 99);
          f.size.set(rnd(30, 50), rnd(5, 9));
        }
      });
      remove(smokes, (s) => {
        s.pos.add(s.vel);
        s.pos.x -= scr;
        s.vel.mul(0.95);
        color(s.isEnemy && s.ticks < 20 ? "light_red" : "light_black");
        box(s.pos, 3 + cos(s.ticks * 0.03) * 5);
        s.ticks += sqrt(difficulty);
        return s.ticks > 60;
      });
      player.vx +=
        ((input.isPressed ? 2 : 0.2) * sqrt(difficulty) - player.vx) * 0.2;
      player.pos.x += player.vx - scr;
      color("blue");
      char("a", player.pos);
      color("purple");
      rect(player.pos.x - 3, player.pos.y, -player.vx * 3, 1);
      if (playerMissiles.length === 0) {
        color("cyan");
        box(player.pos.x, player.pos.y + 3, 5, 2);
        if (input.isJustPressed) {
          play("select");
          multiplier = 1;
          enemies.forEach((e) => {
            playerMissiles.push({
              pos: vec(player.pos.x, player.pos.y + 3),
              vel: vec(sqrt(difficulty) * 2),
              target: e.pos,
              ticks: 0,
              exTicks: 0,
              smokeTicks: 0,
            });
          });
          missiles.forEach((m) => {
            playerMissiles.push({
              pos: vec(player.pos.x, player.pos.y + 3),
              vel: vec(sqrt(difficulty) * 2),
              target: m.pos,
              ticks: 0,
              exTicks: 0,
              smokeTicks: 0,
            });
          });
        }
      }
      let pmc = playerMissiles.length;
      remove(playerMissiles, (m) => {
        m.pos.add(m.vel);
        m.pos.x += sqrt(difficulty) - scr;
        if (m.exTicks > 0) {
          if (m.pos.y > 90) {
            m.vel.set();
          }
          m.exTicks += sqrt(difficulty);
          m.vel.mul(0.9);
          color("red");
          box(m.pos, 3 + cos(m.exTicks * 0.05) * 9);
          return m.exTicks > 30;
        }
        const d = m.pos.distanceTo(m.target);
        if (d < 9 || m.pos.y > 95 || m.ticks > 120) {
          play("powerUp");
          m.exTicks = 1;
          const s = m.vel.length;
          m.vel.set().addWithAngle(m.pos.angleTo(m.target), s);
        }
        const mv =
          (sqrt(difficulty) / sqrt(d + 9)) *
          (m.ticks < 9 ? 0.1 : m.ticks < 20 ? 3 : 1);
        m.vel.addWithAngle(m.pos.angleTo(m.target), mv);
        m.vel.mul(m.ticks < 20 ? 0.7 : 0.95);
        m.ticks += sqrt(difficulty);
        color("cyan");
        bar(m.pos, 3, 2, m.vel.angle);
        m.smokeTicks += sqrt(difficulty);
        if (m.smokeTicks > 5) {
          smokes.push({
            pos: vec(m.pos),
            vel: vec(m.vel).mul(0.5),
            ticks: 0,
            isEnemy: false,
          });
          m.smokeTicks -= 5;
        }
      });
      if (pmc > 0 && playerMissiles.length === 0) {
        play("coin");
      }
      nextEnemyDist -= scr;
      if (nextEnemyDist < 0) {
        enemies.push({
          pos: vec(203, rnd() < 0.5 ? rnd(5, 35) : rnd(55, 85)),
          vx: rnd(sqrt(difficulty)) * 0.5,
          ma: PI + rnds(0.2, PI / 5),
          fireTicks: ceil(rnd(10, 30) / sqrt(difficulty)),
        });
        nextEnemyDist += rnd(40, 60) / difficulty;
      }
      remove(enemies, (e) => {
        e.pos.x -= e.vx + scr;
        e.fireTicks--;
        if (e.fireTicks === 0) {
          play("laser");
          missiles.push({
            pos: vec(e.pos.x, e.pos.y + 3),
            angle: e.ma,
            va: 0,
            speed: sqrt(difficulty),
            smokeTicks: 0,
          });
        }
        color("purple");
        if (char("b", e.pos).isColliding.rect.red) {
          play("explosion");
          particle(e.pos, 15, 2);
          addScore(multiplier, e.pos);
          if (multiplier < 64) {
            multiplier *= 2;
          }
          return true;
        }
        if (e.fireTicks > 0) {
          color("black");
          bar(e.pos.x, e.pos.y + 3, 3, 3, e.ma);
        }
        return e.pos.x < -3;
      });
      const vva = sqrt(difficulty) * 0.0005;
      remove(missiles, (m) => {
        m.pos.addWithAngle(m.angle, m.speed);
        m.pos.x -= scr;
        const ta = m.pos.angleTo(player.pos);
        const oy = wrap(ta - m.angle, -PI, PI);
        m.va += (oy > 0 ? 1 : -1) * vva;
        m.angle = clamp(
          wrap(m.angle + m.va, 0, PI * 2),
          (PI / 4) * 3,
          (PI / 4) * 5
        );
        color("black");
        const c = bar(m.pos, 3, 3, m.angle).isColliding;
        m.smokeTicks += sqrt(difficulty);
        if (m.smokeTicks > 9) {
          smokes.push({
            pos: vec(m.pos),
            vel: vec().addWithAngle(m.angle, m.speed * 0.3),
            ticks: 0,
            isEnemy: true,
          });
          m.smokeTicks -= 9;
        }
        color("red");
        if (c.rect.red) {
          play("hit");
          particle(m.pos, 9, 2);
          addScore(multiplier, m.pos);
          if (multiplier < 64) {
            multiplier *= 2;
          }
          return true;
        } else if (c.char.a) {
          play("explosion");
          end();
        }
        if (m.pos.y > 90) {
          particle(m.pos);
          return true;
        }
        return m.pos.x < -3;
      });
    }
    window.update = update;
  },
  balltour() {
    title = "BALL TOUR";

    description = `
    [Hold]
     Move forward
    `;

    characters = [
      `
    llllll
    l l ll
    l l ll
    llllll
     l  l
     l  l
      `,
      `
    llllll
    l l ll
    l l ll
    llllll
    ll  ll
      `,
      `
     lll
    ll ll
    l lll
    lllll
     lll
     ll
    `,
    ];

    options = {
      theme: "dark",
      isReplayEnabled: true,
      seed: 7,
    };

    /** @type {{pos: Vector, yAngle: number, vx: number, ticks: number}} */
    let player;
    /** @type {{pos: Vector, vy: number}[]} */
    let spikes;
    let nextSpikeDist;
    /** @type {Vector[]} */
    let balls;
    let nextBallDist;
    let multiplier;

    function update() {
      if (!ticks) {
        if (!isReplaying) {
          sss.setTempo(80);
          // Play BGM at the start of the game.
          // The 'bgm' variable is assigned MML string copied from the clipboard.
          sss.playMml(bgm);
        }
        player = { pos: vec(90, 50), yAngle: 0, vx: 0, ticks: 0 };
        spikes = [];
        nextSpikeDist = 0;
        balls = [];
        nextBallDist = 9;
        multiplier = 1;
      }
      color("blue");
      rect(0, 90, 99, 9);
      nextSpikeDist -= player.vx;
      if (nextSpikeDist < 0) {
        spikes.push({
          pos: vec(-3, rnd(10, 80)),
          vy: rnd() < 0.2 ? rnds(1, difficulty) * 0.3 : 0,
        });
        nextSpikeDist += rnd(9, 49);
      }
      color("black");
      remove(spikes, (s) => {
        s.pos.x += player.vx;
        s.pos.y += s.vy;
        if (s.pos.y < 10 || s.pos.y > 80) {
          s.vy *= -1;
        }
        if (text("*", s.pos).isColliding.char.d) {
          return true;
        }
        return s.pos.x > 103;
      });
      const py = player.pos.y;
      player.yAngle += difficulty * 0.05;
      player.pos.y = sin(player.yAngle) * 30 + 50;
      player.ticks += clamp((py - player.pos.y) * 9 + 1, 0, 9);
      if (input.isJustPressed) {
        // Play the `hit` sound effect.
        play("hit");
      }
      player.vx = (input.isPressed ? 1 : 0.1) * difficulty;
      char(addWithCharCode("a", floor(player.ticks / 50) % 2), player.pos);
      color("red");
      if (char("c", player.pos.x, player.pos.y - 6).isColliding.text["*"]) {
        // Play the `explosion` sound effect.
        play("explosion");
        gameOver();
      }
      nextBallDist -= player.vx;
      if (nextBallDist < 0) {
        const p = vec(-3, rnd(20, 70));
        color("transparent");
        if (char("c", p).isColliding.text["*"]) {
          nextBallDist += 9;
        } else {
          balls.push(p);
          nextBallDist += rnd(25, 64);
        }
      }
      color("green");
      remove(balls, (b) => {
        b.x += player.vx;
        const c = char("c", b).isColliding.char;
        if (c.a || c.b || c.c) {
          addScore(floor(multiplier), player.pos);
          multiplier += 10;
          // Play the `select` sound effect.
          play("select");
          return true;
        }
        return b.x > 103;
      });
      multiplier = clamp(multiplier - 0.02 * difficulty, 1, 999);
      color("black");
      text(`x${floor(multiplier)}`, 3, 9);
    }

    function gameOver() {
      // Stop BGM at the end of the game.
      sss.stopMml();
      end();
    }

    // MML for BGM.
    const bgm = [
      // Specify the tone as `@synth`.
      // `@s308454596`sets the random number seed to generate the tone.
      "@synth@s308454596 v50 l16 o4 r4b4 >c+erer8.<b b2 >c+2 <b2 >c+ec+<ar>c+r<a f+g+af+rf+er e2",
      "@synth@s771118616 v35 l4 o4 f+f+ f+1 >c+ <g+ f+f+ eg+ ab b2",
      "@synth@s848125671 v40 l4 o4 d+16d+16f+16e16e16e16e16<b16 >ee b8.b16r8>f+8 c+c+ <b>f+ <aa a2 bb",
      // Set the drum part with '@d'.
      "@explosion@d@s364411560 v40 l16 o4 cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8. cr8.cr8.",
      "@explosion@d@s152275772 v40 l16 o4 r8crcrcr8. cccrcr8. crcrcr8. crcrcr8. crcrcr8. crcrcr8. crcrcr8. crcrcr",
      "@hit@d@s234851483 v50 l16 o4 rcr4^16c rcr4. ccr4^16c rcr4.^16 cr4^16c rcr4.^16 cr4^16c rcr4.",
    ];
    window.update = update;
  },
  bsfish() {
    title = "BS FISH";

    description = `
    [Hold] Speed up
    `;

    characters = [
      `
      rrr
    rrbrrr
     rrr r
    `,
      `
     ll
      ll
    llllly

    `,
      `

    llllly
      ll
     ll
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 4,
    };

    /** @type {{pos: Vector, vx: number, ticks: number}} */
    let bird;
    /**
     * @type {{
     * pos: Vector, vel: Vector, type: "normal" | "eye" | "big" | "fake"
     * }[]}
     */
    let fishes;
    let nextFishTicks;
    let nextBigFishCount;
    let scrX;
    let multiplier;

    function update() {
      if (!ticks) {
        bird = { pos: vec(20, 20), vx: 1, ticks: 0 };
        fishes = [];
        nextFishTicks = 0;
        nextBigFishCount = 3;
        scrX = 0;
        multiplier = 1;
      }
      if (input.isJustPressed) {
        play("select");
      }
      const scr = bird.pos.x > 30 ? (bird.pos.x - 30) * 0.1 * sqrt(difficulty) : 0;
      bird.vx += ((input.isPressed ? 3 * sqrt(difficulty) : 0.1) - bird.vx) * 0.2;
      bird.ticks += bird.vx;
      bird.pos.x += bird.vx - scr;
      color("black");
      char(addWithCharCode("b", floor(bird.ticks / 10) % 2), bird.pos);
      nextFishTicks--;
      if (nextFishTicks < 0) {
        const pos = vec(rnd(130, 220), 120);
        const vel = vec(
          -rnd(1, 1.5) * 0.5 * sqrt(difficulty),
          -2.5 * sqrt(difficulty)
        );
        let type = "normal";
        nextBigFishCount--;
        if (nextBigFishCount < 0) {
          type = rnd() < 0.5 ? "big" : "fake";
          nextBigFishCount = rnd(3, 9);
        }
        if (type === "big") {
          if (rnd() < 0.7) {
            vel.y *= 1.125;
            vel.x *= 0.9;
          } else {
            vel.y *= 0.97;
            vel.x *= 1.5;
          }
        }
        // @ts-ignore
        fishes.push({ pos, vel, type });
        nextFishTicks = rnd(40, 60) / difficulty;
      }
      remove(fishes, (f) => {
        const pp = vec(f.pos);
        f.vel.y += 0.03 * difficulty;
        f.pos.add(f.vel);
        f.pos.x -= scr;
        color("black");
        const sc = f.type === "big" || f.type === "fake" ? 6 : 1;
        const wy = 50 + 2 * sc;
        if (f.pos.y > wy) {
          color("blue");
        } else {
          if (f.type === "fake") {
            const eye = [2, 1];
            [
              [2, 0],
              [3, 0],
              [4, 0],
              [0, 1],
              [1, 1],
              [2, 1],
              [3, 1],
              [4, 1],
              [5, 1],
              [1, 2],
              [2, 2],
              [3, 2],
              [5, 2],
            ].forEach((p) => {
              const x = p[0];
              const y = p[1];
              fishes.push({
                pos: vec(f.pos.x + x * 6 - 15, f.pos.y + y * 6 - 6),
                vel: vec(f.vel),
                type: x == eye[0] && y === eye[1] ? "eye" : "normal",
              });
            });
            return true;
          }
          if (f.type === "big") {
            color("white");
            line(f.pos.x, f.pos.y - 3, f.pos.x - 10, f.pos.y);
            line(f.pos.x, f.pos.y - 5, f.pos.x + 16, f.pos.y);
            line(f.pos.x, f.pos.y + 5, f.pos.x - 16, f.pos.y);
            line(f.pos.x, f.pos.y + 5, f.pos.x + 16, f.pos.y);
          }
          color(f.type === "eye" ? "blue" : "black");
        }
        char("a", f.pos, { scale: { x: sc, y: sc } });
        if (f.type !== "big" && f.pos.distanceTo(bird.pos) < 6) {
          addScore(multiplier, f.pos);
          if (f.type === "normal") {
            play("coin");
            multiplier++;
          } else {
            play("powerUp");
            multiplier += 10;
          }
          return true;
        }
        if (f.pos.x < -18 || f.pos.y > 120) {
          if (f.type !== "big" && multiplier > 1) {
            multiplier--;
          }
          return true;
        }
        if ((pp.y - wy) * (f.pos.y - wy) < 0) {
          play("hit");
        }
      });
      color("transparent");
      if (
        char(addWithCharCode("b", floor(bird.ticks / 10) % 2), bird.pos).isColliding
          .rect.white
      ) {
        play("explosion");
        end();
      }
      scrX = wrap(scrX - scr, -10, 210);
      color("blue");
      rect(0, 50, 200, 2);
      color("cyan");
      times(5, (i) => {
        rect(wrap(scrX + (220 / 5) * i, -10, 210), 50, 9, 2);
      });
      color("black");
      text(`x${multiplier}`, 3, 9);
    }
    window.update = update;
  },
  futurewake() {
    title = "FUTURE WAKE";

    description = `
    [Slide] Move
    `;

    characters = [];

    options = {
      theme: "crt",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 7,
    };

    /** @type {{pos: Vector, vel: Vector, speed: number}} */
    let ballRoot;
    /** @type {{pos: Vector, vel: Vector}} */
    let ballWake;
    let ballDist;
    /** @type {Color}} */
    let wakeColor;
    let wakeDist;
    let wakeCount;
    let ballPos;
    let isHittingRacket;
    let multiplier;
    const ballSize = 3;

    function update() {
      if (!ticks) {
        ballRoot = {
          pos: vec(50, 50),
          vel: vec().addWithAngle(PI / 4, ballSize),
          speed: 1,
        };
        ballWake = {
          pos: vec(),
          vel: vec(),
        };
        wakeColor = "light_black";
        ballDist = wakeDist = wakeCount = 0;
        ballPos = vec();
        multiplier = 1;
        isHittingRacket = false;
      }
      color("light_blue");
      rect(0, 0, 7, 100);
      rect(93, 0, 7, 100);
      const rx = clamp(input.pos.x, 17, 83);
      color("blue");
      box(rx, 5, 20, 5);
      box(rx, 95, 20, 5);
      wakeColor = "light_black";
      wakeDist = 0;
      wakeCount = 99;
      ballDist += ballRoot.speed;
      ballWake.pos.set(ballRoot.pos);
      ballWake.vel.set(ballRoot.vel);
      isHittingRacket = false;
      while (wakeCount > 0) {
        updateBall();
        wakeCount--;
      }
      // @ts-ignore
      if (wakeColor === "light_green") {
        ballRoot.speed += difficulty;
      } else {
        ballRoot.speed = difficulty;
      }
      color("black");
      box(ballPos, ballSize);
      if (ballPos.y < 0 || ballPos.y > 99) {
        play("explosion");
        end();
      }
      if (isHittingRacket) {
        ballDist = 0;
        addScore(floor(multiplier), ballPos.x, clamp(ballPos.y, 30, 80));
        multiplier += 10;
        if (multiplier > 100) {
          ballRoot.vel.x += rnds(1);
          ballRoot.vel.normalize().mul(3);
        }
      }
      multiplier = clamp(multiplier * 0.99, 1, 100.99);
      text(`x${floor(multiplier)}`, 3, 9);

      function updateBall() {
        wakeDist += ballSize;
        if (wakeColor === "light_black" && wakeDist >= ballDist) {
          const r = (wakeDist - ballDist) / ballSize;
          ballPos.set(
            ballWake.pos.x + ballWake.vel.x * (1 - r),
            ballWake.pos.y + ballWake.vel.y * (1 - r)
          );
          wakeColor = "light_cyan";
        }
        if (
          wakeColor === "light_cyan" &&
          (ballWake.pos.y < 7 || ballWake.pos.y > 93)
        ) {
          wakeColor = "light_red";
          wakeCount = 5;
        }
        ballWake.pos.add(ballWake.vel);
        color(wakeColor);
        const c = box(ballWake.pos, ballSize).isColliding.rect;
        if (c.light_blue) {
          if (
            (ballWake.pos.x < 50 && ballWake.vel.x < 0) ||
            (ballWake.pos.x > 50 && ballWake.vel.x > 0)
          ) {
            ballWake.vel.x *= -1;
          }
        }
        if (
          c.blue &&
          ((ballWake.pos.y < 50 && ballWake.vel.y < 0) ||
            (ballWake.pos.y > 50 && ballWake.vel.y > 0))
        ) {
          const d = (ballWake.pos.x - rx) / 10;
          if (abs(d) < 0.6) {
            ballWake.vel.y *= -1;
          } else {
            let a = d > 0 ? PI / 4 + (1 - d) : (PI / 4) * 3 - (1 + d);
            if (ballWake.pos.y > 50) {
              a *= -1;
            }
            ballWake.vel.set().addWithAngle(a, ballSize);
          }
          if (wakeDist < ballDist) {
            play("hit");
            ballRoot.pos.set(ballWake.pos);
            ballRoot.vel.set(ballWake.vel);
            ballPos.set(ballWake.pos);
            isHittingRacket = true;
          }
          wakeColor = "light_green";
          wakeCount = 9;
        }
      }
    }
    window.update = update;
  },
  geocent() {
    title = "GEOCENT";

    description = `
    [Hold]
     Speed up & Turn
    `;

    characters = [];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 1,
    };

    /**
     * @type {{
     * cPos: Vector, radius: number, angle: number, av: number,
     * size: number, color: Color, pos: Vector
     * }[]}
     */
    let stars;
    /**
     * @type {{
     * angle: number, va: number, dist: number, speed: number,
     * posHistory: Vector[], crates: number[],
     * }}
     */
    let rocket;
    /** @type {Vector[]} */
    let bgStars;

    function update() {
      if (!ticks) {
        let av = 0.03;
        // @ts-ignore
        stars = times(9, (i) => {
          av *= 0.7;
          return {
            cPos: vec(),
            radius: i * 4,
            angle: rnd(PI * 2),
            av,
            size: [3, 1, 1, 2, 1, 1, 1, 1, 1][i],
            color: [
              "yellow",
              "red",
              "red",
              "cyan",
              "red",
              "red",
              "red",
              "red",
              "red",
            ][i],
            pos: vec(),
          };
        });
        rocket = {
          angle: 0,
          va: 0,
          dist: undefined,
          speed: 0,
          posHistory: [],
          crates: [],
        };
        bgStars = times(20, () => vec(rnd(99), rnd(99)));
      }
      color("light_black");
      bgStars.forEach((s) => {
        box(s, 1);
      });
      stars.forEach((s) => {
        s.angle += s.av * difficulty;
        s.cPos.set(50, 50).addWithAngle(s.angle, s.radius);
      });
      let ep = stars[3].cPos;
      stars.forEach((s) => {
        s.pos.set(s.cPos).sub(ep).add(50, 50);
        color(s.color);
        arc(s.pos, s.size);
      });
      if (rocket.dist == null) {
        rocket.angle = ((rndi(4) + 0.3 + rnd(0.4)) * PI) / 2;
        rocket.dist = abs(sin(rocket.angle * 2)) * 25 + 36;
        rocket.speed = 0;
        rocket.posHistory = [];
        const cn = rocket.crates.length + 1;
        rocket.crates = times(cn, (i) => (i + 1) * 9);
      }
      if (input.isJustPressed) {
        play("select");
        rocket.speed += difficulty;
      }
      rocket.speed +=
        ((input.isPressed ? 5 : 1) * difficulty * 0.1 - rocket.speed) * 0.5;
      rocket.dist -= rocket.speed;
      rocket.va +=
        ((input.isPressed ? 0.03 : -0.003) * difficulty - rocket.va) * 0.05;
      rocket.angle += rocket.va;
      const p = vec(50, 50).addWithAngle(rocket.angle, rocket.dist);
      rocket.posHistory.unshift(vec(p));
      color("black");
      remove(rocket.crates, (c) => {
        const cp = c >= rocket.posHistory.length ? p : rocket.posHistory[c];
        const cc = box(cp, 2).isColliding.rect;
        if (cc.red || cc.yellow) {
          play("hit");
          particle(cp);
          return true;
        }
      });
      color("red");
      particle(p, 1, rocket.speed * 3, rocket.angle, 0.5);
      color("blue");
      bar(vec(p).addWithAngle(rocket.angle, 2), 2, 3, rocket.angle + PI / 2);
      color("black");
      const c = bar(p, 1, 3, rocket.angle).isColliding.rect;
      if (c.cyan) {
        play("coin");
        addScore(rocket.crates.length, p);
        rocket.dist = undefined;
      } else if (c.red || c.yellow) {
        play("explosion");
        end();
      }
    }
    window.update = update;
  },
  infrange() {
    title = "INF RANGE";

    description = `
    [Tap]  Turn 90
    [Hold] Turn slow
    `;

    characters = [];

    options = {
      theme: "shapeDark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{pos:Vector, angle: number, angleVel: number, speed: number }[]} */
    let arrows;
    let nextArrowTicks;
    /** @type Vector */
    let pos;
    let angle;
    let speed;
    let tapAngle;
    let tapTicks;
    let scr;
    let multiplier;
    /** @type {{pos:Vector, size: Vector}[]} */
    let lines;

    function update() {
      if (!ticks) {
        arrows = [];
        nextArrowTicks = 200;
        pos = vec(50, 80);
        angle = tapAngle = -PI / 2;
        speed = 1;
        tapTicks = -99;
        scr = vec();
        multiplier = 10.9;
        lines = [];
        for (let i = 0; i < 5; i++) {
          lines.push({ pos: vec(50, i * 20), size: vec(100, 1) });
        }
        for (let i = 0; i < 5; i++) {
          lines.push({ pos: vec(i * 20, 50), size: vec(1, 100) });
        }
      }
      pos.addWithAngle(angle, speed);
      if (pos.x < 40) {
        scr.x = (40 - pos.x) * 0.2;
      } else if (pos.x > 60) {
        scr.x = (60 - pos.x) * 0.2;
      }
      if (pos.y < 40) {
        scr.y = (40 - pos.y) * 0.2;
      } else if (pos.y > 60) {
        scr.y = (60 - pos.y) * 0.2;
      }
      color("light_green");
      for (let i = 0; i < 5; i++) {
        const l = lines[i];
        l.pos.y = wrap(l.pos.y + scr.y, 0, 100);
        box(l.pos, l.size);
      }
      for (let i = 5; i < 10; i++) {
        const l = lines[i];
        l.pos.x = wrap(l.pos.x + scr.x, 0, 100);
        box(l.pos, l.size);
      }
      pos.add(scr);
      color("blue");
      bar(pos, 5, 2, angle);
      particle(pos, 1, speed, angle + PI, 0.2);
      color("green");
      bar(vec(pos).addWithAngle(angle, 4), 3, 2, angle + PI / 2);
      if (input.isJustPressed) {
        play("laser");
        tapAngle = angle;
        tapTicks = ticks;
      }
      if (input.isPressed) {
        angle += 0.02 * difficulty;
        speed += (1 - speed) * 0.1;
      } else {
        speed += (difficulty - speed) * 0.05;
      }
      if (input.isJustReleased) {
        if (ticks - tapTicks < 9) {
          play("select");
          angle = tapAngle + PI / 2;
        }
      }
      arrows = arrows.filter((a) => {
        a.angle += a.angleVel;
        a.pos.addWithAngle(a.angle, a.speed);
        a.pos.add(scr);
        a.pos.wrap(-3, 103, -3, 103);
        color("red");
        const c = bar(a.pos, 5, 2, a.angle).isColliding.rect;
        if (c.blue || c.green) {
          if (!checkCollision(a)) {
            play("powerUp");
            particle(a.pos, 9, (speed + a.speed) * 2);
            addScore(floor(multiplier), a.pos);
            multiplier += 10;
            return false;
          }
        }
        if (rnd() < 0.2) {
          particle(a.pos, 1, a.speed, a.angle + PI, 0.1);
        }
        color("yellow");
        if (
          bar(vec(a.pos).addWithAngle(a.angle, 4), 2, 2, a.angle + PI / 2)
            .isColliding.rect.blue
        ) {
          if (!checkCollision(a)) {
            play("lucky");
            end();
          }
        }
        return true;
      });
      if (arrows.length === 0) {
        nextArrowTicks = 0;
      }
      nextArrowTicks -= sqrt(difficulty);
      if (nextArrowTicks < 0) {
        let p = vec();
        let isApp = false;
        for (let i = 0; i < 9; i++) {
          p.set(rnd(10, 90), rnd(10, 90));
          if (
            abs(wrap(pos.x - p.x, -50, 50)) + abs(wrap(pos.y - p.y, -50, 50)) >
            36
          ) {
            isApp = true;
            break;
          }
        }
        if (isApp) {
          play("hit");
          arrows.push({
            pos: p,
            angle: rnd(PI * 2),
            angleVel: rnds(sqrt(difficulty - 1) * 0.05),
            speed: rnd(1, difficulty) / 2,
          });
          nextArrowTicks = rnd(150, 250);
        }
      }
      multiplier -= 0.02;
      if (multiplier < 10.9) {
        multiplier = 10.9;
      }
      color("black");
      text(`+${floor(multiplier)}`, 3, 97);

      function checkCollision(a) {
        if (abs(wrap(angle + PI - a.angle, -PI, PI)) < 0.7) {
          a.angle += PI;
          a.pos.addWithAngle(a.angle, a.speed * 2);
          angle += PI;
          speed = 1;
          return true;
        } else {
          return false;
        }
      }
    }
    window.update = update;
  },
  mrider() {
    title = "M RIDER";

    description = `
    [Hold] Go up
    `;

    characters = [
      `
      ll
      l  l
     llll
    l l
     l l
    ll  l
    `,
      `
      ll
     l
    llll
     l
      l
       ll
    `,
      `
    l
    ll
    llllll
     ll
     l
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{pos: Vector, vel: Vector}[]} */
    let missiles;
    let nextMissileTicks;
    /**
     * @type {{
     * pos: Vector, vel: Vector, removeTicks: number, baseRemoveTicks: number,
     * }[]}
     */
    let planes;
    let nextPlaneTicks;
    /** @type {{pos: Vector, vel: Vector, missile: any}} */
    let rider;
    let multiplier;

    function update() {
      if (!ticks) {
        missiles = [{ pos: vec(30, 50), vel: vec(1) }];
        nextMissileTicks = 9;
        planes = [];
        nextPlaneTicks = 0;
        rider = { pos: vec(), vel: vec(), missile: missiles[0] };
        multiplier = 1;
      }
      if (input.isJustPressed) {
        play("select");
      }
      if (rider.missile == null) {
        rider.vel.x += (input.isPressed ? 0.04 : -0.02) * sqrt(difficulty);
        rider.vel.y += (input.isPressed ? 0.01 : 0.05) * sqrt(difficulty);
        rider.vel.mul(0.99);
        rider.pos.add(rider.vel);
      } else {
        const m = rider.missile;
        m.vel.y += (input.isPressed ? -1 : 1) * 0.05 * difficulty;
        m.vel.y *= 0.99;
        m.vel.x += (sqrt(difficulty) - m.vel.x) * 0.1;
        rider.pos.set(m.pos.x, m.pos.y - 4);
        rider.vel.set(m.vel);
      }
      const scr =
        rider.pos.x > 50 ? (rider.pos.x - 50) * 0.1 * sqrt(difficulty) : 0;
      rider.pos.x -= scr;
      color("black");
      char(
        rider.missile == null ? "b" : "a",
        rider.pos.x,
        clamp(rider.pos.y, -2, 99),
        {
          rotation: rider.missile != null ? 0 : floor(ticks / 10) % 4,
        }
      );
      if ((rider.missile != null && rider.pos.y < -1) || rider.pos.y > 99) {
        play("explosion");
        end();
      }
      nextMissileTicks--;
      if (nextMissileTicks < 0) {
        const pos = vec(210, rnd(40, 70));
        missiles.push({
          pos,
          vel: vec(rnd(0.4, 0.5) * sqrt(difficulty)).rotate(
            pos.angleTo(0, rnd(50, 60)) + PI
          ),
        });
        nextMissileTicks = rnd(60, 300) / sqrt(difficulty);
      }
      remove(missiles, (m) => {
        m.pos.add(m.vel);
        m.pos.x -= scr;
        color("light_red");
        box(m.pos.x - 9, m.pos.y, 5);
        particle(m.pos.x - 9, m.pos.y, m === rider.missile ? 3 : 2, 1, PI, 0.5);
        color(m === rider.missile ? "red" : "black");
        if (box(m.pos, 18, 3).isColliding.char.b) {
          play("powerUp");
          multiplier = ceil(multiplier * 0.5);
          rider.missile = m;
        }
        return !m.pos.isInRect(-9, -3, 230, 116);
      });
      nextPlaneTicks--;
      if (nextPlaneTicks < 0) {
        const pos = vec(203, rnd(30, 90));
        planes.push({
          pos,
          vel: vec(rnd(0.05, 0.3) * sqrt(difficulty)).rotate(
            pos.angleTo(0, rnd(40, 90)) + PI
          ),
          removeTicks: 0,
          baseRemoveTicks: 0,
        });
        nextPlaneTicks = rnd(20, 24) / sqrt(difficulty);
      }
      remove(planes, (p) => {
        p.pos.add(p.vel);
        p.pos.x -= scr;
        if (p.removeTicks > 0) {
          color("light_red");
          particle(p.pos, 1, 1);
          p.removeTicks -= sqrt(difficulty);
          if (p.removeTicks <= 0) {
            play("coin");
            particle(p.pos, 9, 2);
            addScore(multiplier, p.pos);
            multiplier++;
            const rt = p.baseRemoveTicks * 0.9;
            if (rt > 2) {
              planes.forEach((ap) => {
                if (ap === p) {
                  return;
                }
                if (ap.pos.distanceTo(p.pos) < 36) {
                  line(ap.pos, p.pos);
                  ap.removeTicks = ap.baseRemoveTicks = rt;
                }
              });
            }
            return true;
          }
        }
        color("black");
        const c = char("c", p.pos).isColliding.rect;
        if (c.red) {
          if (rider.missile != null) {
            play("jump");
            particle(p.pos, 9, 3);
            rider.vel.y = -2 * sqrt(difficulty);
            rider.missile.pos.x = -99;
            rider.missile = undefined;
          }
          p.baseRemoveTicks = p.removeTicks = 9;
        }
        return !p.pos.isInRect(-3, -3, 206, 106);
      });
      color("black");
      text(`x${multiplier}`, 3, 9);
    }
    window.update = update;
  },
  notturn() {
    title = "NOT TURN";

    description = `
    [Hold]
     Turn & Speed up
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
        `,
      `

    llllll
    ll l l
    ll l l
    llllll
    ll  ll
        `,
      `
    llllll
    l ll l
    l ll l
    llllll
     l  l
     l  l
        `,
      `

    llllll
    l ll l
    l ll l
    llllll
     l  l
        `,
      `
      lll
    ll l l
     llll
      ll
     l  l
     l  l
      `,
      `

      lll
    ll l l
     llll
     l  l
    ll  ll
      `,
      `
     llll
    l ll l
     llll
      ll
     l  l
     l  l
      `,
      `

     llll
    l ll l
     llll
      ll
     l  l
      `,
      `
      ll
     l ll
     llll
      ll
      `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 80,
    };

    /** @type {{pos: Vector}[]} */
    let bars;
    let nextBarDist;
    /**
     * @type {{
     * pos: Vector, vel: Vector, xIndex: number, noTurnDist: number, dotDist: number
     * }[]}
     */
    let enemies;
    let nextEnemyTicks;
    /**
     * @type {{
     * pos: Vector, vel: Vector, xIndex: number, noTurnDist: number, speed: number
     * }}
     */
    let player;
    let dots;
    let multiplier;
    const xBarCount = 5;
    const xBarInterval = 20;
    const xBarPadding = (100 - (xBarCount - 1) * xBarInterval) / 2;

    function update() {
      if (!ticks) {
        bars = [];
        nextBarDist = 0;
        enemies = [];
        nextEnemyTicks = 20;
        const xIndex = 2;
        player = {
          pos: vec(xBarPadding + xBarInterval * xIndex, 99),
          vel: vec(0, 1),
          xIndex,
          noTurnDist: 5,
          speed: 1,
        };
        dots = [];
        multiplier = 1;
      }
      let scr;
      if (player.pos.y > 20) {
        scr = (player.pos.y - 20) * 0.1;
      }
      nextBarDist -= scr;
      if (nextBarDist < 0) {
        let i1 = rndi(xBarCount - 1);
        let i2 = rndi(xBarCount - 1);
        bars.push({
          pos: vec(calcBarX(i1) + xBarInterval / 2, 102),
        });
        if (abs(i2 - i1) > 1) {
          bars.push({
            pos: vec(calcBarX(i2) + xBarInterval / 2, 102),
          });
        }
        nextBarDist += rnd(9, 12);
      }
      color("light_black");
      times(xBarCount, (i) => {
        box(calcBarX(i), 50, 3, 100);
      });
      color("light_blue");
      remove(bars, (b) => {
        b.pos.y -= scr;
        box(b.pos, xBarInterval - 3, 3);
        return b.pos.y < -1;
      });
      const sp = clamp(sqrt(difficulty) * player.speed * 0.2, 0, 3);
      player.pos.add(vec(player.vel).mul(sp));
      player.noTurnDist -= player.vel.y * sp;
      let pc;
      if (player.vel.x !== 0) {
        const bx = calcBarX(player.xIndex);
        if ((player.pos.x - bx) * player.vel.x > 0) {
          player.pos.x = bx;
          player.vel.set(0, 1);
        }
        pc = addWithCharCode("a", floor(ticks / (input.isPressed ? 10 : 20)) % 2);
      } else {
        if (player.noTurnDist < 0 && input.isPressed) {
          color("transparent");
          if (
            box(player.pos.x + 6, player.pos.y + 3, 1, 1).isColliding.rect
              .light_blue
          ) {
            play("select");
            player.vel.set(1, 0);
            player.xIndex++;
            player.noTurnDist = 5;
          } else if (
            box(player.pos.x - 6, player.pos.y + 3, 1, 1).isColliding.rect
              .light_blue
          ) {
            play("select");
            player.vel.set(-1, 0);
            player.xIndex--;
            player.noTurnDist = 5;
          }
        }
        pc = addWithCharCode("c", floor(ticks / (input.isPressed ? 10 : 20)) % 2);
      }
      if (input.isJustPressed) {
        play("laser");
      }
      if (input.isJustReleased) {
        play("hit");
      }
      player.speed += ((input.isPressed ? 4 : 1) - player.speed) * 0.2;
      color("black");
      char(pc, player.pos, { mirror: { x: player.vel.x > 0 ? 1 : -1 } });
      player.pos.y -= scr;
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        const xIndex = rndi(xBarCount);
        enemies.push({
          pos: vec(calcBarX(xIndex), 103),
          vel: vec(0, -1),
          xIndex,
          noTurnDist: 0,
          dotDist: 0,
        });
        nextEnemyTicks = rnd(100, 150) / difficulty;
      }
      remove(enemies, (e) => {
        const sp = clamp(sqrt(difficulty) * 0.3, 0, 3);
        e.pos.add(vec(e.vel).mul(sp));
        e.noTurnDist += e.vel.y * sp;
        if (e.vel.x !== 0) {
          const bx = calcBarX(e.xIndex);
          if ((e.pos.x - bx) * e.vel.x > 0) {
            e.pos.x = bx;
            e.vel.set(0, -1);
          }
        } else if (e.noTurnDist < 0) {
          color("transparent");
          if (box(e.pos.x + 6, e.pos.y + 3, 1, 1).isColliding.rect.light_blue) {
            e.vel.set(1, 0);
            e.xIndex++;
            e.noTurnDist = 5;
          } else if (
            box(e.pos.x - 6, e.pos.y + 3, 1, 1).isColliding.rect.light_blue
          ) {
            e.vel.set(-1, 0);
            e.xIndex--;
            e.noTurnDist = 5;
          }
        }
        color("red");
        const c = char("e", e.pos).isColliding.char;
        if (c.a || c.b || c.c || c.d) {
          play("explosion");
          end();
        }
        e.pos.y -= scr;
        e.dotDist -= sp;
        if (e.dotDist < 0) {
          e.dotDist += 6;
          dots.push({ pos: vec(e.pos) });
        }
        if (e.pos.y < -3) {
          if (multiplier > 1) {
            multiplier--;
          }
          return true;
        }
      });
      color("yellow");
      remove(dots, (d) => {
        const c = char("i", d.pos).isColliding.char;
        if (c.a || c.b || c.c || c.d) {
          play("coin");
          addScore(multiplier, d.pos);
          multiplier++;
          return true;
        }
        d.pos.y -= scr;
        return d.pos.y < -3;
      });
      color("black");
      text(`x${multiplier}`, 3, 10);

      function calcBarX(i) {
        return i * xBarInterval + xBarPadding;
      }
    }
    window.update = update;
  },
  parking() {
    title = "PARKING";

    description = `
    [Hold]
     Turn right
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 3,
    };

    /** @type {{pos: Vector, color: Color}[]} */
    let cars;
    let carAngle;
    let carCount;
    let nextCarDist;
    /** @type {{pos: Vector, angle: number, color: Color}[]} */
    let parkedCars;
    let nextParkedCarDist;
    let gold;
    let roadY;
    let multiplier;

    function update() {
      if (!ticks) {
        cars = [];
        carAngle = -PI / 2;
        nextCarDist = 0;
        carCount = 1;
        parkedCars = [];
        nextParkedCarDist = 0;
        gold = undefined;
        roadY = 0;
        multiplier = 1;
      }
      const carSpeed = difficulty;
      let scr = carSpeed * 1.05;
      if (cars.length > 0) {
        const cy = cars[0].pos.y;
        if (cy < 50) {
          scr += (50 - cy) * 0.1;
        }
      } else {
        nextCarDist--;
      }
      roadY -= scr;
      color("light_black");
      rect(0, 0, 11, 100);
      rect(89, 0, 11, 100);
      times(3, (x) => {
        const lx = 30 + x * 20;
        times(6, (y) => {
          const ly = y * 20 - (roadY % 20) - 10;
          box(lx, ly, 3, 10);
        });
      });
      color("light_yellow");
      rect(82, (-roadY % 93) + 6, 7, 90);
      rect(82, (-roadY % 93) - 88, 7, 90);
      color("white");
      box(93, (-roadY % 200) - 50, 7, 44);
      color("light_black");
      let ly = (-roadY % 200) - 69;
      ["P", "A", "R", "K", "I", "N", "G"].forEach((c) => {
        text(c, 92, ly);
        ly += 6;
      });
      if (gold == null) {
        gold = vec(rnd(40, 70), rnd(-50, -20));
      }
      color("yellow");
      box(gold, 8);
      color("white");
      text("$", gold);
      gold.y += scr;
      if (gold.y > 103) {
        if (multiplier > 1) {
          multiplier--;
        }
        gold = undefined;
      }
      nextParkedCarDist -= scr;
      if (nextParkedCarDist < 0) {
        play("laser");
        parkedCars.push({
          pos: vec(rnd(80, 84), -5),
          angle: rnd((-PI / 8) * 3, -PI / 8),
          // @ts-ignore
          color: ["red", "blue", "cyan", "purple"][rndi(4)],
        });
        nextParkedCarDist = rnd() < 0.7 ? rnd(8, 12) : rnd(100, 200);
      }
      remove(parkedCars, (c) => {
        c.pos.y += scr;
        drawCar(c.pos, c.angle, c.color);
        return c.pos.y > 105;
      });
      nextCarDist -= scr - carSpeed;
      if (cars.length < carCount && nextCarDist < 0) {
        play("hit");
        cars.push({
          pos: vec(rnd(20, 60), -5),
          // @ts-ignore
          color: ["red", "blue", "cyan", "purple"][rndi(4)],
        });
        nextCarDist = 15 * sqrt(difficulty);
      }
      carAngle += (input.isPressed ? 1 : -1) * sqrt(difficulty) * 0.1;
      carAngle = clamp(carAngle, -PI / 2, 0);
      remove(cars, (c) => {
        const ca = c.pos.y < 3 ? -PI / 2 : carAngle;
        c.pos.addWithAngle(ca, carSpeed);
        c.pos.y += scr;
        const cl = drawCar(c.pos, ca, c.color).rect;
        if (cl.red || cl.blue || cl.cyan || cl.purple) {
          play("explosion");
          color("light_red");
          text("X", c.pos);
          end();
        }
        if (cl.light_yellow) {
          play("powerUp");
          addScore(multiplier * 10, c.pos);
          parkedCars.push({ pos: c.pos, angle: carAngle, color: c.color });
          carCount += 1 / carCount;
          return true;
        }
        if (cl.yellow) {
          if (gold.y > -3) {
            play("coin");
            addScore(multiplier, gold);
            multiplier++;
          }
          gold = undefined;
        }
        if (c.pos.y > 103) {
          play("explosion");
          color("light_red");
          text("X", c.pos.x, 96);
          end();
        }
      });

      function drawCar(p, a, c) {
        const o = vec();
        color("black");
        o.set(p).addWithAngle(a + PI / 4, 3);
        box(o, 3);
        o.set(p).addWithAngle(a + (PI / 4) * 3, 3);
        box(o, 3);
        o.set(p).addWithAngle(a + (PI / 4) * 5, 3);
        box(o, 3);
        o.set(p).addWithAngle(a + (PI / 4) * 7, 3);
        box(o, 3);
        color(c);
        return bar(p, 4, 4, a).isColliding;
      }
    }
    window.update = update;
  },
  pillars3d() {
    title = "PILLARS 3D";

    description = `
    [Slide] Move
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 20,
    };

    /** @type {{x: number, z: number, size: Vector, color: Color}[]} */
    let pillars;
    let nextPillarTicks;
    let nextYellowPillar;
    let pos;
    let vy;
    let multiplier;

    function update() {
      if (!ticks) {
        pillars = [{ x: 0, z: 20, size: vec(100, 100), color: "yellow" }];
        nextPillarTicks = nextYellowPillar = 9;
        pos = vec(50, 10);
        vy = 0;
        multiplier = 1;
      }
      nextPillarTicks--;
      if (nextPillarTicks < 0) {
        nextYellowPillar--;
        pillars.unshift({
          x: rnds(60, 160),
          z: 20,
          size: vec(rnd(50, 100), rnd(70, 180)),
          color: nextYellowPillar < 0 ? "yellow" : "black",
        });
        nextPillarTicks = 20 / difficulty;
        if (nextYellowPillar < 0) {
          nextYellowPillar = 9;
        }
      }
      color("light_black");
      rect(0, 60, 100, 1);
      color("black");
      pos.x = clamp(input.pos.x, 6, 93);
      pos.y += vy;
      vy += 0.1 * difficulty;
      text("TT", pos.x - 3, pos.y).isColliding.rect;
      if (pos.y > 95) {
        play("explosion");
        end();
      }
      pillars = pillars.filter((p) => {
        color(p.color);
        if (
          box(
            p.x / p.z + 50,
            p.size.y / 3 / p.z + 60,
            p.size.x / p.z,
            p.size.y / p.z
          ).isColliding.text.T
        ) {
          const ty = p.size.y / 3 / p.z + 60 - p.size.y / p.z / 2;
          if (vy > 0) {
            play("laser");
            vy = -2.5 * sqrt(difficulty);
            if (pos.y > ty) {
              pos.y = ty;
            }
          }
          addScore(multiplier, p.x / p.z + 50, ty);
          if (p.color === "yellow") {
            play("select");
            multiplier++;
          }
          return false;
        }
        p.z -= difficulty * 0.2;
        return p.z > 1;
      });
    }
    window.update = update;
  },
  slalom() {
    title = "SLALOM";

    description = `
    [Hold] Turn
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 14,
      theme: "pixel",
    };

    let walls;
    let wallSide;
    let wallAppDist;
    let scrolling;
    let pos;
    let vel;
    let angle;
    let minDist;
    let targetWall;
    let rocks;
    let rockAppDist;

    function update() {
      if (!ticks) {
        walls = [];
        wallSide = 1;
        wallAppDist = 0;
        scrolling = 0;
        pos = vec(90, 90);
        angle = (-PI / 4) * 3;
        vel = vec(1).rotate(angle);
        minDist = 99;
        targetWall = undefined;
        rocks = [];
        rockAppDist = 0;
      }
      rockAppDist -= scrolling;
      if (rockAppDist < 0) {
        const x = rnd() < 0.5 ? rndi(-5, 5) : rndi(95, 105);
        rocks.push({ p: vec(x, -9), s: vec(rndi(9, 19), rndi(5, 9) * 2) });
        rockAppDist += 10;
      }
      color("purple");
      rocks = rocks.filter((r) => {
        r.p.y += scrolling;
        box(r.p, r.s);
        return r.p.y < 109;
      });
      wallAppDist -= scrolling;
      if (wallAppDist < 0) {
        play("select");
        walls.push({ y: -5, side: wallSide, length: rndi(40, 60) });
        wallSide *= -1;
        wallAppDist += rndi(80, 90);
      }
      color("red");
      let tw = undefined;
      walls = walls.filter((w) => {
        w.y += scrolling;
        box(w.side === 1 ? 99 - w.length / 2 : w.length / 2, w.y, w.length, 4);
        if (tw == null && w.y < pos.y + 9) {
          tw = w;
        }
        return w.y < 105;
      });
      if (tw !== targetWall) {
        targetWall = tw;
        const s = floor(100 / (sqrt(minDist) + 1)) - 15;
        if (s > 0) {
          play("coin");
          addScore(s, pos);
        }
        minDist = 99;
      }
      color("black");
      if (input.isPressed) {
        angle += (targetWall || { side: 0 }).side * 0.07 * difficulty;
        particle(pos, 1, vel.length, angle + PI, 0.2);
      }
      vel.mul(1 - 0.02 / difficulty).add(vec(0.03).rotate(angle));
      pos.add(vel);
      scrolling = 0;
      if (pos.y < 88) {
        scrolling += (88 - pos.y) * 0.5;
      }
      pos.y += scrolling;
      bar(vec(pos).add(vec(2, 2).rotate(angle)), 1, 2, angle);
      bar(vec(pos).add(vec(-2, 2).rotate(angle)), 1, 2, angle);
      bar(vec(pos).add(vec(2, -2).rotate(angle)), 1, 2, angle);
      bar(vec(pos).add(vec(-2, -2).rotate(angle)), 1, 2, angle);
      color("blue");
      const pc = bar(pos, 4, 3, angle).isColliding.rect;
      if (pc.red || pc.purple || !pos.isInRect(0, 0, 99, 99)) {
        play("explosion");
        end();
      }
      const w = targetWall || { y: 0, length: 0, side: 1 };
      const wp = vec(w.side === 1 ? 99 - w.length : w.length, w.y);
      const d = wp.distanceTo(pos);
      if (d < minDist) {
        minDist = d;
      }
    }
    window.update = update;
  },
  slanes() {
    title = "S LANES";

    description = `
    [Hold]
     Shot & Forward
    `;

    characters = [
      `
    rllbb
    lllccb
    LlyL b
    `,
      `
      r rr
    rrRrRR
      grr
      grr
    rrRrRR
      r rr
    `,
      `
     LLLL
    LyyyyL
    LyyyyL
    LyyyyL
    LyyyyL
     LLLL
    `,
      `
    l Llll
    l Llll
    `,
    ];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 1,
    };

    /** @type {{pos: Vector, vx: number, laneIndex: number}[]} */
    let enemies;
    let nextEnemyTicks;
    /** @type {{pos: Vector, laneIndex: number}[]} */
    let coins;
    /** @type {{pos: Vector, vx: number}[]} */
    let shots;
    /**
     * @type {{
     * pos: Vector, laneIndex: number, targetY: number,
     * laneTicks: number, shotTicks: number
     * }}
     */
    let ship;
    let laneSpeeds;
    let multiplier;
    const laneWidth = 20;
    const laneCount = 4;
    const shipX = 3;

    function update() {
      if (!ticks) {
        enemies = [];
        nextEnemyTicks = 0;
        coins = [];
        shots = [];
        ship = {
          pos: vec(shipX, calcY(0)),
          laneIndex: 0,
          targetY: calcY(0),
          laneTicks: 0,
          shotTicks: 0,
        };
        laneSpeeds = times(laneCount, () => 1);
        multiplier = 1;
      }
      nextEnemyTicks--;
      if (nextEnemyTicks < 0) {
        play("select");
        const laneIndex = rndi(laneCount);
        enemies.push({
          pos: vec(103, calcY(laneIndex)),
          vx: -rnd(1, sqrt(difficulty)) * 0.2,
          laneIndex,
        });
        nextEnemyTicks = rnd(60, 90) / difficulty;
      }
      color("black");
      if (input.isPressed) {
        if (input.isJustPressed) {
          ship.pos.x = shipX;
        } else {
          ship.pos.x = clamp(ship.pos.x + sqrt(difficulty) * 0.3, 0, 50);
        }
        ship.pos.y = ship.targetY = calcY(ship.laneIndex);
        ship.shotTicks--;
        if (ship.shotTicks < 0) {
          play("laser");
          shots.push({
            pos: vec(ship.pos.x, wrap(ship.pos.y, 0, 100)),
            vx: difficulty * 2,
          });
          ship.shotTicks = ship.laneTicks = 20 / sqrt(difficulty);
        }
      } else {
        play("hit");
        ship.laneTicks--;
        if (ship.laneTicks < 0) {
          ship.laneIndex = wrap(ship.laneIndex + 1, 0, laneCount);
          ship.targetY = calcY(ship.laneIndex) + (ship.laneIndex === 0 ? 100 : 0);
          ship.pos.y = wrap(ship.pos.y, 0, 100);
          ship.laneTicks = 20 / sqrt(difficulty);
        }
        ship.pos.x += (shipX - ship.pos.x) * 0.3;
        ship.pos.y += (ship.targetY - ship.pos.y) * 0.3;
      }
      char("a", ship.pos.x, wrap(ship.pos.y, 0, 100));
      color("light_purple");
      times(laneCount, (i) => {
        laneSpeeds[i] += (0.9 - laneSpeeds[i]) * 0.02;
        text(times(ceil(laneSpeeds[i]), () => "<").join(""), 9, calcY(i));
      });
      color("black");
      const cvx = -difficulty * 0.2;
      remove(coins, (c) => {
        c.pos.x += cvx;
        if (char("c", c.pos).isColliding.char.a) {
          play("coin");
          addScore(multiplier, c.pos);
          multiplier++;
          return true;
        }
        if (c.pos.x < -3) {
          play("explosion");
          laneSpeeds[c.laneIndex]++;
          if (multiplier > 1) {
            multiplier--;
          }
          return true;
        }
      });
      shots.forEach((s) => {
        s.pos.x += s.vx;
        char("d", s.pos);
      });
      color("black");
      remove(enemies, (e) => {
        e.pos.x += e.vx * laneSpeeds[e.laneIndex];
        if (char("b", e.pos).isColliding.char.d) {
          play("powerUp");
          particle(e.pos);
          coins.push({ pos: e.pos, laneIndex: e.laneIndex });
          return true;
        }
        if (e.pos.x < 9) {
          play("lucky");
          color("red");
          text("X", 3, e.pos.y);
          end();
          color("black");
        }
      });
      color("transparent");
      remove(shots, (s) => {
        return s.pos.x > 103 || char("d", s.pos).isColliding.char.b;
      });

      function calcY(i) {
        return i * laneWidth + laneWidth / 2 + 12;
      }
    }
    window.update = update;
  },
  tlanes() {
    title = "T LANES";

    description = `
    [Tap]
     Change direction
    `;

    characters = [
      `
    yyyyy
    yllly
    yllly
    yyyyy
    `,
      `
     yyy
    yllly
     yllly
      yllly
       yyy
    `,
      `
    rrrrr
     rrrr
      rrr
       rr
        r
    `,
      `
    l
    lll
    lllll
    lll
    l
    `,
      `
        b
       bb
      bbb
     bbbb
    bbbbb
    `,
      `
    pLwwLp
    LpwwpL
    wwwwww
    LpwwpL
    pLwwLp
    `,
    ];

    options = {
      theme: "shape",
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 9,
    };

    /** @type {{pos: Vector, angle: -1 | 1, currentAngle: -1 | 0 | 1}[]} */
    let crosses;
    let nextCrossDist;
    let nextCrossLanes;
    let crossCount;
    /** @type {Vector[]} */
    let stops;
    let nextStopDist;
    /**
     * @type {{
     * pos: Vector, angle: -1 | 0 | 1, speed: number, ty: number, onArrow: boolean,
     * invDist: number
     * }[]}
     */
    let cars;
    let nextCarDist;
    let scr;
    let scrOfs;
    const laneCount = 5;
    const laneInterval = (100 - 20) / (laneCount - 1);

    function update() {
      if (!ticks) {
        crosses = [];
        nextCrossDist = 0;
        nextCrossLanes = undefined;
        crossCount = 0;
        stops = [];
        nextStopDist = 199;
        const cy = 10 + laneInterval * floor(laneCount / 2);
        cars = [
          {
            pos: vec(20, cy),
            angle: 0,
            speed: 0.1,
            ty: 0,
            onArrow: false,
            invDist: 0,
          },
          {
            pos: vec(99, cy),
            angle: 0,
            speed: 0,
            ty: 0,
            onArrow: false,
            invDist: 0,
          },
        ];
        nextCarDist = 0;
        scr = 0;
        scrOfs = 0;
      }
      let carCount = 0;
      cars.forEach((c) => {
        if (c.speed > 0) {
          carCount++;
        }
      });
      if (carCount === 0) {
        end();
      }
      nextCrossDist -= scr;
      if (nextCrossDist < 0) {
        addScore(carCount);
        crossCount--;
        if (crossCount < 0) {
          nextCrossLanes = times(
            laneCount * 2,
            (i) => !(i === laneCount - 1 || i === laneCount)
          );
          crossCount = laneCount * 2 - 3;
        }
        let i = rndi(laneCount * 2);
        while (!nextCrossLanes[i]) {
          i = wrap(i + 1, 0, laneCount * 2);
        }
        nextCrossLanes[i] = false;
        const angle = i < laneCount ? 1 : -1;
        const currentAngle = rnd() < 0.5 ? 0 : angle;
        crosses.push({
          pos: vec(200, 10 + laneInterval * (i % laneCount)),
          angle,
          currentAngle,
        });
        nextCrossDist = 24;
      }
      color("light_black");
      times(laneCount, (i) => {
        const y = 10 + laneInterval * i;
        rect(0, y - 1, 200, 1);
        rect(0, y + 1, 200, 1);
      });
      if (input.isJustPressed) {
        play("select");
      }
      remove(crosses, (c) => {
        c.pos.x -= scr;
        if (input.isJustPressed) {
          c.currentAngle = c.currentAngle === 0 ? c.angle : 0;
        }
        color(
          c.currentAngle === 0
            ? "light_black"
            : c.currentAngle === -1
            ? "red"
            : "blue"
        );
        line(
          c.pos.x,
          c.pos.y - 1,
          c.pos.x + laneInterval,
          c.pos.y - 1 + laneInterval * c.angle,
          1
        );
        line(
          c.pos.x,
          c.pos.y + 1,
          c.pos.x + laneInterval,
          c.pos.y + 1 + laneInterval * c.angle,
          1
        );
        color("black");
        char(addWithCharCode("c", c.currentAngle + 1), c.pos.x + 3, c.pos.y);
        return c.pos.x < -laneInterval;
      });
      nextStopDist -= scr;
      if (nextStopDist < 0) {
        stops.push(vec(205, 10 + laneInterval * rndi(laneCount)));
        nextStopDist += rnd(99, 120);
      }
      color("black");
      remove(stops, (s) => {
        s.x -= scr;
        const c = char("f", s).isColliding.char;
        if (c.c || c.d || c.e) {
          return true;
        }
        return s.x < -3;
      });
      nextCarDist -= scr;
      if (nextCarDist < 0) {
        cars.push({
          pos: vec(203, 10 + laneInterval * rndi(laneCount)),
          angle: 0,
          speed: 0,
          ty: 0,
          onArrow: false,
          invDist: 0,
        });
        nextCarDist += rnd(40, 60);
      }
      let maxX = 0;
      remove(cars, (c) => {
        c.pos.x -= scr;
        if (input.isJustPressed && c.pos.x < 50) {
          c.pos.x -= (50 - c.pos.x) * 0.1;
        }
        if (c.speed > 0) {
          c.speed += (1 - c.speed) * 0.05;
        }
        c.pos.addWithAngle((PI / 4) * c.angle, c.speed * sqrt(difficulty));
        if (
          (c.angle === -1 && c.pos.y < c.ty) ||
          (c.angle === 1 && c.pos.y > c.ty)
        ) {
          c.pos.y = c.ty;
          c.angle = 0;
          c.invDist = 5;
        }
        color("black");
        const cl = char(c.angle === 0 ? "a" : "b", c.pos, {
          mirror: { y: c.angle === 0 ? 1 : c.angle },
        }).isColliding.char;
        c.invDist -= sqrt(difficulty);
        if (c.angle === 0 && c.invDist < 0 && cl.f) {
          if (c.speed > 0) {
            play("explosion");
            particle(c.pos);
          }
          return true;
        }
        if (c.speed === 0 && cl.a) {
          play("powerUp");
          addScore(carCount * 10, c.pos);
          c.speed = rnd(0.01, 0.3);
        }
        if (c.speed > 0 && c.angle === 0) {
          if (!c.onArrow) {
            const na = cl.c ? -1 : cl.e ? 1 : 0;
            if (na !== 0) {
              play("laser");
              color("transparent");
              for (let i = 0; i < 9; i++) {
                c.pos.x--;
                const cl = char("a", c.pos).isColliding.char;
                if (!(cl.c || cl.e)) {
                  break;
                }
              }
              c.angle = na;
              c.ty = c.pos.y + laneInterval * na;
              c.onArrow = true;
            }
            if (cl.d) {
              c.onArrow = true;
            }
          } else {
            if (!(cl.c || cl.d || cl.e)) {
              c.onArrow = false;
            }
          }
        }
        if (c.speed > 0 && c.pos.x > maxX) {
          maxX = c.pos.x;
        }
        return c.pos.x < -3;
      });
      if (cars.length === 0) {
        end();
      }
      scr = maxX > 50 ? (maxX - 50) * 0.1 : 0;
    }
    window.update = update;
  },
  twolane() {
    title = "TWO LANE";

    description = `
    [Tap]
     Change Lane
    [Hold]
     Accel
    `;

    characters = [
      `
    ll  ll
    llrrll
      rr
     rppr
    llrrll
    ll  ll
    `,
      `
     yyyy
    yyYYyy
    yyYYyy
    yyYYyy
    yyYYyy
     yyyy
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 10,
    };

    /**
     * @type {{
     * y: number, type: "left" | "right" | "both", coin: "left" | "right"| "none",
     * index: number
     * }[]}
     */
    let roads;
    let speed;
    let x;
    let targetX;
    let currentType;
    let lastScore;
    let multiplier;
    let lastMultiplier;
    let isOutOfCourse;

    function update() {
      if (!ticks) {
        roads = times(12, (i) => {
          return {
            y: i * 10 - 10,
            type: "both",
            coin: "none",
            index: i,
          };
        });
        speed = 1;
        x = targetX = 30;
        currentType = "both";
        lastScore = 0;
        multiplier = lastMultiplier = 1;
        isOutOfCourse = false;
      }
      color("light_green");
      rect(0, 0, 100, 100);
      if (input.isJustPressed) {
        play("laser");
        targetX = targetX === 30 ? 70 : 30;
      }
      if (isOutOfCourse) {
        speed *= 1 - 0.1 * sqrt(difficulty);
        if (speed < 0.1) {
          play("lucky");
          end();
        }
      } else if (input.isPressed) {
        speed += difficulty * 0.02;
      } else {
        speed += (difficulty - speed) * 0.1;
      }
      const sl = clamp(difficulty * 3, 1, 9);
      if (speed > sl) {
        speed = sl;
      }
      x += (targetX - x) * (0.15 * sqrt(speed));
      color("black");
      char("a", x, 90);
      roads.forEach((r) => {
        const py = r.y;
        r.y = wrap(r.y + speed, -10, 110);
        if (r.y < py) {
          if (rnd() < 0.1) {
            r.type =
              currentType === "both" ? (rnd() < 0.5 ? "left" : "right") : "both";
            currentType = r.type;
          } else {
            r.type = currentType;
          }
          if (r.coin !== "none") {
            if (multiplier > 1) {
              multiplier--;
            }
          }
          if (rnd() < 0.2) {
            r.coin = r.type === "both" ? (rnd() < 0.5 ? "left" : "right") : r.type;
          } else {
            r.coin = "none";
          }
        }
        color("light_black");
        rect(r.type === "right" ? 50 : 10, r.y, r.type === "both" ? 80 : 40, 10);
        color("white");
        if (r.index % 2 === 0) {
          if (r.type === "left" || r.type === "both") {
            rect(11, r.y, 5, 10);
          }
          if (r.type === "right" || r.type === "both") {
            rect(84, r.y, 5, 10);
          }
        } else {
          rect(r.type === "right" ? 50 : 47, r.y, r.type === "both" ? 6 : 3, 10);
        }
        if (r.coin !== "none") {
          color("black");
          const x = r.coin === "left" ? 30 : 70;
          if (char("b", x, r.y + 5).isColliding.char.a) {
            play("coin");
            lastScore = floor(speed * speed + 1);
            lastMultiplier = multiplier;
            addScore(lastScore * multiplier);
            if (multiplier < 32) {
              multiplier++;
            }
            r.coin = "none";
          }
        }
      });
      color("black");
      const c = char("a", x, 90).isColliding.rect;
      if (!c.light_black && !c.white) {
        play("hit");
        isOutOfCourse = true;
        multiplier = 1;
      } else {
        isOutOfCourse = false;
      }
      if (lastScore > 0) {
        color("black");
        text(`+${lastScore}x${lastMultiplier}`, 3, 9);
      }
    }
    window.update = update;
  },
  antlion() {
    title = "ANT LION";

    description = `
    [Hold] Walk
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{angle: number, av: number, dist: number, bar: any, barLength: number, ticks: number}} */
    let ant;
    /** @type {{angle: number, av: number, length: number, dist: number, speed: number}[]} */
    let bars;
    let nextBarTicks;
    let sandTicks;
    let multiplier;
    const cp = vec(50, 50);

    function update() {
      if (!ticks) {
        ant = {
          angle: PI / 2,
          av: 0,
          dist: 40,
          bar: undefined,
          barLength: 0,
          ticks: 0,
        };
        bars = [];
        nextBarTicks = 0;
        sandTicks = 0;
        multiplier = 0;
      }
      color("light_yellow");
      sandTicks += difficulty;
      arc(50, 50, wrap(70 - ((sandTicks / 3) % 70), 0, 70), 5);
      color("red");
      text("<", 48 + sin(ticks * 0.1) * 2, 50);
      text(">", 52 - sin(ticks * 0.1) * 2, 50);
      color("black");
      let c;
      let ap;
      if (ant.bar == null) {
        if (input.isPressed) {
          play("hit");
          ant.ticks += difficulty;
        }
        ap = vec(cp).addWithAngle(ant.angle, ant.dist);
        ant.av += ((input.isPressed ? 1 : -1) * 0.02 * difficulty - ant.av) * 0.1;
        ant.angle += ant.av;
        ant.dist -= 0.05 * difficulty * (ap.isInRect(0, 0, 99, 99) ? 1 : 2);
        c = bar(ap, 3, 3, ant.angle + PI / 2).isColliding.text;
        ap.addWithAngle(ant.angle, 3);
        bar(ap, 5, 2, ant.angle + PI / 2, 0.5 + sin(ant.ticks * 0.3) * 0.4);
        ap.addWithAngle(ant.angle, -6);
        bar(ap, 5, 2, ant.angle + PI / 2, 0.5 - sin(ant.ticks * 0.3) * 0.4);
      } else {
        play("laser");
        ant.ticks += difficulty;
        ant.barLength += difficulty * 0.3;
        ant.bar.speed += difficulty * 0.002;
        const b = ant.bar;
        ant.angle = b.angle;
        ant.dist = b.dist + ant.barLength;
        ap = vec(cp).addWithAngle(ant.angle, ant.dist);
        c = bar(ap, 3, 4, ant.angle).isColliding.text;
        ap.addWithAngle(ant.angle + PI / 2, 3);
        bar(ap, 5, 2, ant.angle, 0.5 + sin(ant.ticks * 0.3) * 0.4);
        ap.addWithAngle(ant.angle + PI / 2, -6);
        bar(ap, 5, 2, ant.angle, 0.5 - sin(ant.ticks * 0.3) * 0.4);
        if (ant.barLength > b.length + 6) {
          ant.bar = undefined;
        }
      }
      if (c["<"] || c[">"]) {
        play("explosion");
        end();
      }
      nextBarTicks--;
      if (nextBarTicks < 0) {
        const length = rnd(10, 30);
        bars.push({
          angle: rnd(PI * 2),
          av: (rnd(0.5, 1) * difficulty * -0.05) / length,
          length,
          dist: 75,
          speed: rnd(0.5, 1) * difficulty * 0.2,
        });
        nextBarTicks = rnd(150, 180) / difficulty;
      }
      color("blue");
      remove(bars, (b) => {
        b.angle += b.av;
        const p = vec(cp).addWithAngle(b.angle, b.dist);
        b.dist -= b.speed * (p.isInRect(0, 0, 99, 99) ? 1 : 5);
        if (
          bar(p, b.length, 3, b.angle, 0).isColliding.rect.black &&
          ant.bar == null
        ) {
          play("coin");
          multiplier += 2;
          addScore(multiplier, ap);
          ant.bar = b;
          ant.barLength = ant.dist - b.dist;
        }
        if (b.dist < 0) {
          b.length += b.dist;
          b.dist = 0;
        }
        if (b.length < 0) {
          play("select");
          if (ant.bar === b) {
            ant.bar = undefined;
          }
          if (multiplier > 1) {
            multiplier--;
          }
          return true;
        }
      });
      color("black");
      text(`x${multiplier}`, 3, 9);
    }
    window.update = update;
  },
  balance() {
    title = "BALANCE";

    description = `
    [Slide] Move
    `;

    characters = [];

    options = {
      theme: "shape",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 8,
    };

    /** @type {{x: number, vx: number, angle: number, length: number, angleVel: number}} */
    let pillar;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let coins;
    let nextCoinTicks;
    let coinX;
    let lx;
    let wind;
    const minLength = 20;

    function update() {
      if (!ticks) {
        pillar = { x: 50, vx: 0, angle: 0, length: 20, angleVel: 0 };
        coins = [];
        nextCoinTicks = 0;
        coinX = rnd() < 0.5 ? 20 : 80;
        lx = 50;
        wind = 0;
      }
      color("light_black");
      rect(-50, 90, 200, 10);
      color("white");
      rect(lx, 90, 1, 10);
      const o = input.pos.x - pillar.x;
      if (abs(o) < 99) {
        pillar.vx += o * 0.005;
      }
      wind += rnds(0.01);
      wind *= 0.98;
      pillar.vx -= wind;
      pillar.vx *= 0.95;
      pillar.x += pillar.vx * difficulty;
      pillar.angleVel -= pillar.vx * 0.002;
      pillar.angleVel += pillar.angle * 0.0001 * pillar.length;
      pillar.angleVel *= 1 - 0.1 * sqrt(difficulty);
      pillar.angle += pillar.angleVel * difficulty;
      const tp = vec(pillar.x, 90).addWithAngle(
        pillar.angle - PI / 2,
        pillar.length
      );
      const scr = (50 - tp.x) * 0.2;
      lx = wrap(lx + scr, -5, 105);
      pillar.x += scr;
      tp.x += scr;
      if (pillar.length < minLength) {
        end();
      }
      color("black");
      bar(pillar.x, 90, pillar.length, 3, pillar.angle - PI / 2, 0);
      color("red");
      bar(
        pillar.x,
        90,
        clamp(pillar.length, 0, minLength),
        3,
        pillar.angle - PI / 2,
        0
      );
      color("purple");
      if (box(tp, 5).isColliding.rect.light_black) {
        play("explosion");
        pillar.length /= 2;
        pillar.angleVel *= -0.5;
        if (pillar.length >= minLength) {
          pillar.angle /= 2;
        }
      }
      nextCoinTicks--;
      if (nextCoinTicks < 0) {
        coins.push({ pos: vec(coinX, -3), vel: vec(rnds(1), 0) });
        coinX = wrap(coinX + rnds(1) + scr, -20, 120);
        nextCoinTicks = 5;
      }
      color("yellow");
      remove(coins, (c) => {
        c.vel.x += wind / 2;
        c.pos.add(c.vel);
        c.pos.x += scr;
        c.vel.y += 0.03;
        c.vel.mul(0.98);
        const cl = box(c.pos, 5).isColliding.rect;
        if (cl.black || cl.red || cl.purple) {
          play(cl.purple ? "powerUp" : "coin");
          times(cl.purple ? 3 : 1, (i) => {
            addScore(ceil(pillar.length), c.pos.x, c.pos.y - i * 6);
            if (pillar.length < 64) {
              pillar.length++;
            }
          });
          return true;
        }
        if (cl.light_black) {
          return true;
        }
      });
    }
    window.update = update;
  },
  balloon() {
    title = "BALLOON";

    description = `
    [Slide] Wind
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 27,
      theme: "shape",
    };

    let balloons;
    let addBalloonTicks;
    let prevInputPos;
    let wind;
    let bonuses;
    let addBonusTicks;
    let multiplier;
    let scoreTotal;
    let scorePos;

    function update() {
      if (!ticks) {
        balloons = [];
        addBalloonTicks = 0;
        prevInputPos = vec(input.pos);
        wind = vec();
        bonuses = [];
        addBonusTicks = 0;
      }
      multiplier = 1;
      scoreTotal = 0;
      addBonusTicks--;
      if (addBonusTicks < 0) {
        bonuses.push({
          p: vec(rnd(10, 80), -5),
          v: vec(rnds(0.2), rnd(0.1, 0.25 + difficulty * 0.05)),
          bl: undefined,
        });
        addBonusTicks += 50 / difficulty;
      }
      bonuses = bonuses.filter((b) => {
        if (b.bl != null) {
          color("green");
          b.p.add(vec(b.bl.p).sub(b.p).mul(0.1));
          b.v.add(vec(b.bl.p).sub(b.p).mul(0.02)).mul(0.95);
        } else {
          color("yellow");
          balloons.forEach((bl) => {
            if (bl.p.distanceTo(b.p) < bl.r * 1.3) {
              play("select");
              b.bl = bl;
            }
          });
        }
        if ((b.p.x < 0 && b.v.x < 0) || (b.p.x > 99 && b.v.x > 0)) {
          b.v.x *= -1;
        }
        b.p.add(b.v);
        text("$", b.p);
        if (b.bl == null && b.p.y > 99) {
          play("explosion");
          end();
        }
        if (b.bl != null && !b.bl.isAlive) {
          scoreTotal += multiplier;
          scorePos = b.p;
          multiplier++;
          return false;
        }
        return true;
      });
      if (scoreTotal > 0) {
        play("coin");
        addScore(scoreTotal, scorePos.x, scorePos.y + 9);
      }
      color("cyan");
      const o = vec(input.pos).sub(prevInputPos);
      if (o.length < 9) {
        wind.add(o.mul(0.5)).mul(0.5);
      }
      prevInputPos.set(input.pos);
      particle(input.pos, 3, wind.length, wind.angle, 0.1);
      addBalloonTicks--;
      if (addBalloonTicks < 0) {
        const r = 20;
        balloons.push({
          p: vec(rnd(r, 99 - r), 99 + r),
          v: vec(rnds(1)),
          r,
          t: 0,
          isAlive: true,
        });
        addBalloonTicks += 200;
      }
      color("green");
      balloons = balloons.filter((b) => {
        if (input.pos.distanceTo(b.p) < b.r) {
          b.v.add(wind);
        }
        b.p.add(b.v);
        if ((b.p.x < b.r && b.v.x < 0) || (b.p.x > 99 - b.r && b.v.x > 0)) {
          b.v.x *= -0.7;
        }
        if (b.p.y > 99 - b.r && b.v.y > 0) {
          b.v.y *= -0.7;
        }
        b.v.x *= 0.9;
        b.v.y += (-0.3 - b.v.y) * 0.1;
        b.r *= 1 - b.v.length * 0.003;
        b.t++;
        let a = b.t * 0.03;
        times(7, (i) => {
          bar(vec(b.r).rotate(a).add(b.p), b.r * 0.3, 3, a + PI / 2);
          a += (PI * 2) / 7;
        });
        if (b.p.y < b.r || b.r < 9) {
          b.isAlive = false;
          particle(b.p);
          return false;
        }
        return true;
      });
    }
    window.update = update;
  },
  bamboo() {
    title = "BAMBOO";

    description = `
    [Tap]  Turn
    [Hold] Through
    `;

    characters = [
      `
      ll
      l  l
    lpppp
      prrr
     r
    r
    `,
      `
       ll
       l
    lpppp
     rp  l
    r  r
        r
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 1,
    };

    /** @type {{x: number, height: number, speed: number}[]} */
    let bamboos;
    let nextBambooTicks;
    let x;
    let vx;
    let avx;
    let animTicks;
    let speedBambooTicks;

    function update() {
      if (!ticks) {
        bamboos = [];
        nextBambooTicks = 0;
        x = 190;
        vx = 1;
        avx = 0;
        animTicks = 0;
        speedBambooTicks = 5;
      }
      color("black");
      if (input.isJustPressed) {
        play("select");
        vx *= -1;
      }
      x = wrap(x + vx * difficulty * (1 + avx), -3, 203);
      avx *= 0.9;
      animTicks += difficulty;
      char(
        input.isPressed ? "b" : addWithCharCode("a", floor(animTicks / 20) % 2),
        x,
        87,
        {
          mirror: { x: vx },
        }
      );
      nextBambooTicks--;
      if (nextBambooTicks < 0) {
        speedBambooTicks--;
        bamboos.push({
          x: rnd(5, 195),
          height: 0,
          speed: speedBambooTicks < 0 ? 2 : 1,
        });
        nextBambooTicks = rnd(70, 100) / difficulty;
        speedBambooTicks = rndi(4, 7);
      }
      remove(bamboos, (b) => {
        b.height += b.speed * difficulty * 0.14;
        let h = b.height / 4;
        let y = 90 - h / 2;
        if (h < 1) {
          y += (1 - h) * 3;
          h = 1;
        }
        let c = {};
        times(4, (i) => {
          color(
            b.height < 5
              ? "light_yellow"
              : b.height > 50
              ? "green"
              : b.height > 25
              ? i % 2 === 0
                ? "green"
                : "light_green"
              : b.height > 23
              ? "yellow"
              : i % 2 === 0
              ? "yellow"
              : "light_yellow"
          );
          c = { ...c, ...box(b.x, y, (4 - i) * 2, ceil(h)).isColliding.char };
          y -= h;
        });
        if ((c.a || c.b) && !input.isPressed) {
          if (b.height < 5) {
          } else if (b.height <= 25) {
            let s = ceil((b.height - 5) / 3);
            if (s === 7) {
              s = 10;
              play("powerUp");
            } else {
              play("coin");
            }
            addScore(s * s, b.x, 90 - b.height);
            return true;
          } else {
            play("hit");
            b.speed *= 0.6;
            b.height *= 0.7;
            avx++;
            if (avx > 5) {
              avx = 5;
            }
            vx *= -1;
            particle(
              b.x,
              87,
              9,
              difficulty * (1 + avx) * 0.5,
              vx > 0 ? 0 : PI,
              0.4
            );
            if (b.height <= 25) {
              play("explosion");
              return true;
            }
          }
        }
        if (b.height > 50) {
          b.speed *= 0.997;
        }
        if (b.height >= 89) {
          color("red");
          text("X", b.x, 3);
          play("lucky");
          end();
        }
      });
      color("purple");
      rect(0, 90, 200, 10);
    }
    window.update = update;
  },
  castn() {
    title = "CAST N";

    description = `
    [Hold]    Select power
    [Release] Cast
    [Tap]     Pull
    `;

    characters = [
      `
     YYY
    YyyyY
    YyyyY
    YyyyY
     YYY
    `,
      `
      lll
    l ll l
    llllll
    l llll
      ll
    `,
    ];

    options = {
      viewSize: { x: 150, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{pos: Vector, vel: Vector, nextNode: any}[]} */
    let nodes;
    /** @type {"ready" | "angle" | "throw" | "pull"} */
    let nodesState;
    let throwPower;
    /** @type {{pos: Vector, vel: Vector, type: number}[]} */
    let fishes;
    let nextFishTicks;
    let nextRedFishCount;
    let waterY;
    let multiplier;
    const startPos = vec(5, 20);
    const nodeDist = 9;

    function update() {
      if (!ticks) {
        nodes = times(20, (i) => {
          return { pos: vec(startPos), vel: vec(), nextNode: undefined };
        });
        times(19, (i) => {
          nodes[i + 1].nextNode = nodes[i];
        });
        nodesState = "ready";
        throwPower = 0;
        fishes = [];
        nextFishTicks = 0;
        nextRedFishCount = 1;
        waterY = 40;
        multiplier = 1;
      }
      color("light_yellow");
      line(0, startPos.y + 3, 150, 120);
      color("light_blue");
      rect(0, waterY, 150, 3);
      color("black");
      char("a", nodes[0].pos);
      if (nodesState !== "pull" && waterY < startPos.y - 4) {
        play("explosion");
        end();
      }
      if (nodesState === "ready") {
        if (input.isJustPressed) {
          play("select");
          throwPower = 1;
          nodesState = "angle";
          multiplier = 1;
        }
      }
      if (nodesState === "angle") {
        throwPower += 0.05 * sqrt(difficulty);
        const a = 0.1 - throwPower * 0.2;
        line(startPos, vec(startPos).addWithAngle(a, throwPower * 5 + 3), 2);
        if (input.isJustReleased || throwPower > 3) {
          play("jump");
          throwPower = clamp(throwPower, 1, 3);
          nodesState = "throw";
          nodes[0].vel.set(sqrt(difficulty) * throwPower).rotate(a);
        }
      }
      if (nodesState === "throw") {
        nodes.forEach((n, i) => {
          n.pos.x = clamp(n.pos.x, 0, 147);
          if (i === 0) {
            if (!char("a", n.pos).isColliding.rect.light_yellow) {
              let py = n.pos.y;
              n.pos.add(n.vel);
              if (py < waterY && n.pos.y >= waterY) {
                n.vel.x = 0;
                n.vel.y *= 0.1;
              }
              n.vel.y += (n.pos.y < waterY ? 0.05 : 0.01) * difficulty;
              n.vel.mul(0.99);
            }
          } else {
            if (!line(n.nextNode.pos, n.pos, 2).isColliding.rect.light_yellow) {
              const d = n.pos.distanceTo(n.nextNode.pos);
              if (d > nodeDist) {
                const a = n.nextNode.pos.angleTo(n.pos);
                n.pos.set(n.nextNode.pos).addWithAngle(a, nodeDist);
              }
              n.pos.add(n.vel);
              n.vel.y += (n.pos.y < waterY ? 0.005 : 0.001) * difficulty;
              n.vel.mul(0.99);
            }
          }
        });
        if (input.isJustPressed) {
          play("powerUp");
          nodesState = "pull";
        }
      }
      if (nodesState === "pull") {
        nodes.forEach((n, i) => {
          n.vel.set();
          if (n.pos.distanceTo(startPos) > 1 && n.pos.x > startPos.x) {
            const a = n.pos.angleTo(startPos);
            n.pos.addWithAngle(a, sqrt(difficulty) * 2);
          } else {
            n.pos.set(startPos);
            if (i === 0) {
              nodesState = "ready";
            }
          }
          if (i > 0) {
            line(n.nextNode.pos, n.pos, 2);
          }
        });
      }
      if (fishes.length === 0) {
        nextFishTicks = 0;
      }
      nextFishTicks--;
      if (nextFishTicks < 0) {
        nextRedFishCount--;
        let type = 1;
        if (nextRedFishCount < 0) {
          type = 0;
          nextRedFishCount = rnd(1, 7);
        }
        const c = rndi(3, 8);
        const p = vec(153, rnd(waterY + (type === 0 ? 19 : 9), 90));
        const vx = -rnd(1, sqrt(difficulty)) * (type == 0 ? 0.3 : 0.2);
        times(c, () => {
          fishes.push({
            pos: vec(p)
              .add(rnd(20), rnds(9))
              .clamp(153, 180, waterY + 4, 96),
            vel: vec(vx, 0),
            type,
          });
        });
        nextFishTicks = rnd(120, 150) / sqrt(difficulty);
      }
      remove(fishes, (f) => {
        color(f.type === 0 ? "red" : "blue");
        const c = char("b", f.pos, {
          mirror: { x: f.vel.x < 0 ? -1 : 1 },
        }).isColliding;
        if (c.rect.black || c.char.a) {
          if (nodesState === "pull") {
            const a = f.pos.angleTo(startPos);
            f.pos.addWithAngle(a, sqrt(difficulty) * 2);
            f.pos.y -= difficulty * 0.3;
            if (f.pos.x < startPos.x + 9) {
              addScore(
                f.type === 0 ? -1 : multiplier,
                startPos.x + clamp(multiplier * 6, 0, 140),
                startPos.y + (f.type === 0 ? 9 : 0)
              );
              multiplier++;
              waterY = clamp(
                waterY + (f.type === 0 ? -5 : 1) * sqrt(difficulty),
                0,
                50
              );
              play(f.type === 0 ? "hit" : "coin");
              return true;
            }
          }
          if (!c.rect.light_yellow) {
            f.pos.y += difficulty * 0.3;
          }
          if (rnd() < 0.1) {
            f.vel.x *= -1;
          }
          return;
        }
        if (f.pos.y < waterY + 3) {
          f.vel.y += 0.1;
        } else {
          f.vel.y = 0;
        }
        f.pos.add(f.vel);
        f.vel.x += rnds(sqrt(difficulty)) * 0.01;
        if (c.rect.light_yellow && f.vel.x < 0) {
          f.vel.x *= -1;
        }
        return (f.vel.x > 0 && f.pos.x > 153) || f.pos.x < -3;
      });
      waterY -= sqrt(difficulty) * 0.01;
    }
    window.update = update;
  },
  darkcave() {
    title = "DARK CAVE";

    description = `
    [Slide] Move
    `;

    characters = [];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 6,
    };

    /** @type {{pos: Vector, type: "spike" | "coin"}[]} */
    let objs;
    let nextSpikeDist;
    let nextCoinDist;
    /** @type {{pos: Vector, angle: number, range: number}} */
    let player;
    let pressedTicks;
    const angleWidth = PI / 6;

    function update() {
      if (!ticks) {
        objs = [];
        nextSpikeDist = 0;
        nextCoinDist = 10;
        pressedTicks = 0;
        player = { pos: vec(50, 90), angle: 0, range: 40 };
      }
      const scr = difficulty * (0.1 + player.range * 0.01);
      nextSpikeDist -= scr;
      if (nextSpikeDist < 0) {
        objs.push({ pos: vec(rnd(5, 95)), type: "spike" });
        nextSpikeDist = rnd(20, 30);
      }
      nextCoinDist -= scr;
      if (nextCoinDist < 0) {
        objs.push({ pos: vec(rnd(10, 90)), type: "coin" });
        nextCoinDist = rnd(30, 40);
      }
      const pp = player.pos.x;
      player.pos.x = clamp(input.pos.x, 3, 97);
      const vx = clamp(player.pos.x - pp, -0.1, 0.1);
      player.angle = clamp(player.angle + vx * sqrt(difficulty), -PI / 8, PI / 8);
      player.range *= 1 - 0.001 * sqrt(difficulty);
      color("white");
      box(player.pos, 7);
      remove(objs, (o) => {
        o.pos.y += scr;
        const d = player.pos.distanceTo(o.pos);
        const a = player.pos.angleTo(o.pos) + PI / 2;
        if (abs(a - player.angle) < angleWidth) {
          color(o.type === "coin" ? "yellow" : "purple");
          if (d < player.range) {
            text(o.type === "coin" ? "$" : "*", o.pos);
          } else {
            particle(o.pos, 0.05);
          }
        }
        color("transparent");
        const c = text(o.type === "coin" ? "$" : "*", o.pos).isColliding;
        if (c.rect.white) {
          if (o.type === "coin") {
            play("powerUp");
            addScore(floor(player.range), o.pos);
            player.range = clamp(player.range + 9, 9, 99);
          } else {
            play("explosion");
            color("red");
            text("*", o.pos);
            particle(o.pos);
            player.range /= 3;
          }
          return true;
        }
      });
      color("black");
      if (player.range < 9) {
        color("red");
      }
      const a1 = player.angle - angleWidth - PI / 2;
      const a2 = a1 + angleWidth * 2;
      line(player.pos, vec(player.pos).addWithAngle(a1, player.range), 2);
      line(player.pos, vec(player.pos).addWithAngle(a2, player.range), 2);
      arc(player.pos, player.range, 2, a1, a2);
      if (player.range < 9) {
        play("lucky");
        end();
      }
    }
    window.update = update;
  },
  descents() {
    title = "DESCENT S";

    description = `
    [Hold] Thrust up
    `;

    characters = [
      `
    l cc
    lllll
    llllll
    `,
      `
      ll
      ll
      ll
    llllll
     llll
      ll
    `,
      `
    ll
      l
     l
    lll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 1,
    };

    /**
     * @type {{
     * pos:Vector, vel:Vector, up: number, down: number
     * nextUp: number, nextDown: number
     * }}
     */
    let ship;
    /** @type {{pos:Vector, width: number}[]} */
    let decks;

    function update() {
      if (!ticks) {
        ship = {
          pos: vec(9, 9),
          vel: vec(0.2),
          up: -2,
          down: 2,
          nextUp: -3,
          nextDown: 3,
        };
        decks = [
          {
            pos: vec(30, 50),
            width: 40,
          },
          {
            pos: vec(50, 75),
            width: 35,
          },
          {
            pos: vec(70, 99),
            width: 30,
          },
        ];
      }
      ship.vel.y += input.isPressed ? ship.up * 0.005 : ship.down * 0.005;
      if (input.isJustPressed) {
        play("coin");
      }
      if (input.isJustReleased) {
        play("laser");
      }
      ship.pos.y += ship.vel.y;
      color(ship.vel.y > 1 ? "red" : ship.vel.y > 0.6 ? "yellow" : "blue");
      rect(1, 20, 3, ship.vel.y * 20);
      color("red");
      rect(0, 40, 5, 1);
      let scrY = 0;
      if (ship.pos.y > 19) {
        scrY = (19 - ship.pos.y) * 0.2;
      } else if (ship.pos.y < 9) {
        scrY = (9 - ship.pos.y) * 0.2;
      }
      ship.pos.y += scrY;
      decks.forEach((d, i) => {
        color(i === 0 ? "black" : "light_black");
        d.pos.add(-ship.vel.x, scrY);
        rect(d.pos, d.width, 3);
        if (i === 0) {
          color("yellow");
          rect(0, d.pos.y + 3, d.pos.x + d.width, 2);
          rect(d.pos.x + d.width, 0, 1, d.pos.y + 5);
        }
      });
      color("black");
      const c = char("a", ship.pos).isColliding.rect;
      if (c.black) {
        if (ship.vel.y > 1) {
          play("explosion");
          end();
        } else {
          const d = decks.shift();
          play("powerUp");
          addScore(floor(d.pos.x + d.width - ship.pos.x + 1), ship.pos);
          const ld = decks[decks.length - 1];
          decks.push({
            pos: vec(ld.pos.x + ld.width * 0.7 + rnd(30), ld.pos.y + rnd(20, 40)),
            width: rnd(25, 50),
          });
          ship.up = ship.nextUp;
          ship.down = ship.nextDown;
          ship.nextUp = floor(-difficulty * 4 + rnds(difficulty * 3));
          ship.nextDown = floor(difficulty * 4 + rnds(difficulty * 2));
          ship.vel.set(difficulty * 0.2, 0);
        }
      }
      if (c.yellow || ship.pos.y < 0) {
        play("explosion");
        end();
      }
      color(input.isPressed ? "yellow" : "cyan");
      char("b", 60, 10, { mirror: { y: -1 } });
      color("black");
      text(`${-ship.up}m/s`, 76 - (-ship.up > 9 ? 6 : 0), 10);
      char("c", 97, 9);
      color(!input.isPressed ? "yellow" : "cyan");
      char("b", 60, 17);
      color("black");
      text(`${ship.down}m/s`, 76 - (ship.down > 9 ? 6 : 0), 17);
      char("c", 97, 16);
      text("NEXT", 70, 24);
      color("cyan");
      char("b", 60, 31, { mirror: { y: -1 } });
      color("black");
      text(`${abs(ship.nextUp)}m/s`, 76 - (-ship.nextUp > 9 ? 6 : 0), 31);
      char("c", 97, 30);
      color("cyan");
      char("b", 60, 38);
      color("black");
      text(`${ship.nextDown}m/s`, 76 - (ship.nextDown > 9 ? 6 : 0), 38);
      char("c", 97, 37);
    }
    window.update = update;
  },
  flipbomb() {
    title = "FLIPBOMB";

    description = `
    [Tap] Flip
    `;

    characters = [];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
      theme: "crt",
    };

    let balls, bombs, explosions;
    let bombAppTicks;
    let ballAppTicks;
    let multiplier;

    function update() {
      if (!ticks) {
        balls = [];
        bombs = [];
        explosions = [];
        bombAppTicks = ballAppTicks = 0;
        multiplier = 1;
      }
      color("blue");
      line(99, 75, 75, 86);
      if (input.isJustPressed) {
        play("laser");
        line(70, 89, 50, 80);
        multiplier = 1;
      } else {
        line(70, 89, 50, 98);
      }
      color("purple");
      explosions = explosions.filter((e) => {
        let a = e.a;
        const r = e.t < 20 ? e.t * 0.5 : 20 * 0.5 - (e.t - 20);
        const s = e.t === 0 ? 10 : r + 3;
        times(5, (i) => {
          box(vec(e.p).addWithAngle(a, r), s, s);
          a += (PI * 2) / 5;
        });
        e.t++;
        e.a += 0.2;
        return e.t < 30;
      });
      ballAppTicks -= difficulty;
      if (ballAppTicks < 0) {
        balls.push({ p: vec(99, 70), v: vec(-1, 0.5).mul(difficulty), s: 0 });
        ballAppTicks = 60;
      }
      balls = balls.filter((b) => {
        b.p.add(b.v);
        color(b.s === 0 ? "blue" : "cyan");
        if (b.s === 0) {
          if (b.p.x < 70) {
            if (input.isJustPressed) {
              b.v.set(2, -4).rotate((b.p.x - 70) * 0.06);
              b.s = 1;
            }
          } else if (b.p.x < 50) {
            b.s = 1;
          }
        } else {
          particle(b.p, 1, b.v.length, b.v.angle + PI, 0.1);
        }
        if (box(b.p, 3, 3).isColliding.rect.purple) {
          return false;
        }
        return b.p.isInRect(0, 0, 99, 99);
      });
      bombAppTicks -= difficulty;
      if (bombAppTicks < 0) {
        const p = vec(rnd(80), 0);
        const v = vec(rnd(20, 70), 70)
          .sub(p)
          .div(500 / rnd(1, difficulty));
        bombs.push({ p, v });
        bombAppTicks += rnd(30, 50);
      }
      bombs = bombs.filter((b) => {
        b.p.add(b.v);
        color("red");
        const bc = box(b.p, 5, 5).isColliding.rect;
        if (bc.cyan || bc.purple) {
          play("hit");
          explosions.push({ p: b.p, t: 0, a: rnds(PI) });
          color("purple");
          particle(b.p, 16, 3);
          addScore(multiplier, b.p);
          multiplier++;
          return false;
        }
        if (b.p.y > 99 || bc.blue) {
          play("explosion");
          end();
        }
        return true;
      });
    }
    window.update = update;
  },
  flipo() {
    title = "FLIP O";

    description = `
    [Tap] Flip
    `;

    characters = [];

    options = {
      theme: "shapeDark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      isDrawingScoreFront: true,
      seed: 6,
    };

    /** @type {{pos: Vector, pp: Vector, vel: Vector, angle: number, multiplier: 1}[]} */
    let balls;
    let flipCount;
    /** @type {{pos: Vector, hasBall: boolean}[]} */
    let blocks;
    let nextBlockDist;
    const ballRadius = 2;
    const flipperLength = 12;
    const blockSize = vec(9, 5);
    const blockCount = 8;

    function update() {
      if (!ticks) {
        balls = [
          {
            pos: vec(80, 10),
            pp: vec(80, 10),
            vel: vec(1, 0),
            angle: rnd(PI * 2),
            multiplier: 1,
          },
        ];
        flipCount = 0;
        blocks = [];
        nextBlockDist = 0;
      }
      let maxBlockY = 0;
      blocks.forEach((b) => {
        color(b.hasBall ? "red" : "cyan");
        box(b.pos, blockSize);
        if (b.pos.y > maxBlockY) {
          maxBlockY = b.pos.y;
        }
      });
      let scr = maxBlockY < 29 ? (30 - maxBlockY) * 0.1 : sqrt(difficulty) * 0.02;
      if (input.isJustPressed) {
        play("laser");
        scr += sqrt(difficulty) * 0.3 * balls.length;
        flipCount = (flipCount + 1) % 2;
      }
      color("light_cyan");
      rect(5, 0, 90, 5);
      color("light_blue");
      rect(0, 0, 5, 99);
      rect(95, 0, 5, 99);
      color("blue");
      let c = bar(7, 75, 25, 3, 0.5, 0).isColliding.rect;
      c = { ...c, ...bar(101 - 7, 75, 25, 3, PI - 0.5, 0).isColliding.rect };
      color("purple");
      const f1a = flipCount === 0 ? 0.5 : -0.5;
      c = { ...c, ...bar(50 - 17, 88, flipperLength, 3, f1a, 0).isColliding.rect };
      const f2a = flipCount === 0 ? PI + 0.5 : PI - 0.5;
      c = { ...c, ...bar(51 + 17, 88, flipperLength, 3, f2a, 0).isColliding.rect };
      if (c.cyan || c.red) {
        color("red");
        bar(7, 75, 25, 3, 0.5, 0);
        bar(101 - 7, 75, 25, 3, PI - 0.5, 0);
        play("explosion");
        end();
      }
      if (input.isJustPressed) {
        if (flipCount === 0) {
          bar(51 + 17, 88, flipperLength, 3, PI, 0);
        } else {
          bar(50 - 17, 88, flipperLength, 3, 0, 0);
        }
      }
      remove(balls, (b) => {
        b.pp.set(b.pos);
        b.pp.y += scr;
        b.vel.y += 0.1;
        b.vel.mul(0.99);
        b.pos.add(vec(b.vel).mul(sqrt(difficulty) * 0.5));
        b.pos.y += scr;
        b.angle += b.vel.x * 0.03 + b.vel.y * 0.02;
        color("black");
        const c = arc(b.pos, ballRadius, 3, b.angle, b.angle + PI * 2).isColliding
          .rect;
        if (c.red || c.cyan) {
          addScore(b.multiplier * balls.length, b.pos);
          b.multiplier++;
          color("transparent");
          const cx = arc(b.pp.x, b.pos.y, ballRadius).isColliding.rect;
          const cy = arc(b.pos.x, b.pp.y, ballRadius).isColliding.rect;
          if (!(cx.red || cx.cyan)) {
            reflect(b, b.vel.x > 0 ? -PI : 0);
          }
          if (!(cy.red || cy.cyan)) {
            reflect(b, b.vel.y > 0 ? -PI / 2 : PI / 2);
          }
        }
        if (c.light_cyan) {
          play("hit");
          reflect(b, PI / 2, "light_cyan");
        }
        if (c.light_blue) {
          play("hit");
          reflect(b, b.pos.x < 50 ? 0 : PI, "light_blue");
        }
        if (c.blue) {
          reflect(b, b.pos.x < 50 ? 0.5 - PI / 2 : PI - 0.5 + PI / 2, "blue");
        }
        if (c.purple) {
          if (input.isJustPressed) {
            play("jump");
            const pp = vec(b.pos);
            const pf1a = flipCount === 1 ? 0.5 : -0.5;
            const pf2a = flipCount === 1 ? PI + 0.5 : PI - 0.5;
            reflect(b, b.pos.x < 50 ? pf1a - PI / 2 : pf2a + PI / 2, "purple");
            reflect(b, -PI / 2, "purple");
            reflect(b, b.pos.x < 50 ? f1a - PI / 2 : f2a + PI / 2, "purple");
            b.vel.add(vec(b.pos).sub(pp));
            b.multiplier = 1;
          } else {
            reflect(b, b.pos.x < 50 ? f1a - PI / 2 : f2a + PI / 2, "purple");
          }
        }
        if (b.pos.y > 99 + ballRadius) {
          play("select");
          return true;
        }
      });
      if (balls.length === 0) {
        play("explosion");
        end();
      }
      balls.forEach((b) => {
        balls.forEach((ab) => {
          if (ab === b || ab.pos.distanceTo(b.pos) > ballRadius * 2) {
            return;
          }
          reflect(b, ab.pos.angleTo(b.pos));
        });
      });
      color("transparent");
      remove(blocks, (b) => {
        b.pos.y += scr;
        if (box(b.pos, blockSize).isColliding.rect.black) {
          if (b.hasBall) {
            play("powerUp");
            balls.push({
              pos: vec(b.pos),
              pp: vec(b.pos),
              vel: vec(1, 0).rotate(PI * 2),
              angle: rnd(PI * 2),
              multiplier: 1,
            });
          } else {
            play("coin");
          }
          return true;
        }
      });
      nextBlockDist -= scr;
      while (nextBlockDist < 0) {
        let x = (blockSize.x + 1) / 2;
        const y = -nextBlockDist;
        const br = 0.1 / balls.length;
        for (let i = 0; i < blockCount / 2; i++) {
          if (rnd() < 0.5) {
            blocks.push({ pos: vec(50 - x, y), hasBall: rnd() < br });
            blocks.push({ pos: vec(50 + x, y), hasBall: rnd() < br });
          }
          x += blockSize.x + 1;
        }
        nextBlockDist += blockSize.y + 1;
      }

      function reflect(b, a, c) {
        const oa = wrap(b.vel.angle - a - PI, -PI, PI);
        if (abs(oa) < PI / 2) {
          b.vel.addWithAngle(a, b.vel.length * cos(oa) * 1.7);
        }
        if (c != null) {
          color("transparent");
          for (let i = 0; i < 9; i++) {
            b.pos.addWithAngle(a, 1);
            if (!arc(b.pos, ballRadius).isColliding.rect[c]) {
              break;
            }
          }
        }
      }
    }
    window.update = update;
  },
  golfme() {
    title = "GOLFME";

    description = `
    [Hold]    Change angle
    [Release] Jump
    `;

    characters = [];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    let p, v;
    let isJumping;
    let angle;
    let width;
    let space;
    let scr;
    let playerCollision;

    function update() {
      if (!ticks) {
        p = vec(50, 85);
        isJumping = angle = width = space = 0;
      }
      if (width + space < 0) {
        width = 200;
        space = rnd(50, 150);
      }
      color("blue");
      rect(0, 90, width, 9);
      rect(width + space, 90, 200, 9);
      color("green");
      playerCollision = box(p, 9, 9);
      if (p.x < 0 || p.y > 99) {
        play("lucky");
        end();
      }
      if (isJumping) {
        p.add(v);
        v.y += 0.1;
        if (playerCollision.isColliding.rect.blue) {
          isJumping = angle = 0;
          p.y = 85;
        }
      } else {
        if (input.isPressed) {
          bar(p, 20, 3, (angle -= 0.05), 0);
        }
        if (input.isJustReleased) {
          play("jump");
          isJumping = 1;
          v = vec(4).rotate(angle);
        }
      }
      p.x -= scr = clamp(p.x - 50, 0, 99) * 0.1 + difficulty;
      width -= scr;
      score += scr;
    }
    window.update = update;
  },
  kite() {
    title = "KITE";

    description = `
    [Hold] Blow wind
    `;

    characters = [
      `
    llllll
    ll l l
    ll l l
    llllll
     l  l
     l  l
      `,
      `
    llllll
    ll l l
    ll l l
    llllll
    ll  ll
      `,
      `
         l
    lllll

    llll

    llllll
    `,
      `
     yyyy
    yY YYy
    yY YYy
    yY YYy
    yY YYy
     yyyy
    `,
    ];

    options = {
      viewSize: { x: 200, y: 100 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 5,
    };

    /** @type {{pos: Vector, vel: Vector}} */
    let kite;
    /** @type {{pos: Vector, vel: Vector, ticks: number}} */
    let player;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let winds;
    let nextWindTicks;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let coins;
    let nextCoinDist;
    let groundX;
    /** @type {{pos: Vector, height: number}[]} */
    let spikes;
    /** @type {{yAngle: number, hAngle: number}[]} */
    let spikeAngles;
    let nextSpikeDist;
    const stringDist = 50;

    function update() {
      if (!ticks) {
        kite = { pos: vec(40, 50), vel: vec() };
        player = { pos: vec(20, 87), vel: vec(), ticks: 0 };
        groundX = 0;
        winds = [];
        nextWindTicks = 0;
        coins = [];
        nextCoinDist = 0;
        spikes = [];
        spikeAngles = times(2, (i) => {
          return { yAngle: (i * PI) / 2, hAngle: i * PI };
        });
        nextSpikeDist = 0;
      }
      const sd = sqrt(difficulty);
      const scr = kite.pos.x > 60 ? (kite.pos.x - 60) * 0.1 : 0;
      nextSpikeDist -= scr;
      if (nextSpikeDist < 0) {
        addScore(1);
        spikeAngles.forEach((a, i) => {
          const height = sin(a.yAngle) * 9 + sin(a.hAngle) * 20 - 10;
          a.yAngle += rnd(sd) * 0.2;
          a.hAngle += rnd(sd) * 0.4;
          if (height > 0) {
            spikes.push({
              pos: vec(205, i === 0 ? 0 : 90),
              height: height * (i === 0 ? 1 : -1),
            });
          }
        });
        nextSpikeDist += 10;
      }
      color("red");
      remove(spikes, (s) => {
        s.pos.x -= scr;
        line(s.pos.x - 5, s.pos.y, s.pos.x, s.pos.y + s.height);
        line(s.pos.x + 5, s.pos.y, s.pos.x, s.pos.y + s.height);
        return s.pos.x < -5;
      });
      if (input.isJustPressed) {
        play("select");
      }
      if (input.isPressed) {
        kite.vel.add(difficulty * 0.2, -difficulty * 0.2);
      }
      kite.vel.y += difficulty * 0.01;
      kite.vel.mul(0.95);
      kite.pos.add(kite.vel);
      kite.pos.x -= scr;
      if (kite.pos.y < 0) {
        kite.pos.y = 0;
        kite.vel.y = 0;
      } else if (kite.pos.y > 87) {
        kite.pos.y = 87;
        kite.vel.y = 0;
      }
      color("blue");
      if (box(kite.pos, 6).isColliding.rect.red) {
        const s = kite.pos.y < 50 ? 1 : -1;
        play("hit");
        color("transparent");
        let c = 0;
        while (box(kite.pos, 6).isColliding.rect.red && c < 9) {
          kite.pos.y += 3 * s;
          c++;
        }
        kite.vel.y = sqrt(c) * s * 2 * sd;
      }
      color("light_black");
      let p = vec(kite.pos.x - 3, kite.pos.y + 3);
      line(p, vec(p).add(-kite.vel.x * 3, kite.vel.y + 9), 2);
      p = vec(kite.pos.x + 3, kite.pos.y + 3);
      line(p, vec(p).add(-kite.vel.x * 3, kite.vel.y + 9), 2);
      line(kite.pos, player.pos, 2);
      player.pos.add(player.vel);
      player.pos.x -= scr;
      if (player.pos.y < 87) {
        player.vel.y += sd * sqrt(99 - player.pos.y) * 0.01;
        player.vel.x *= 0.95;
        player.ticks = 0;
      } else {
        player.vel.y = 0;
        player.pos.y = 87;
        player.vel.x *= 0.9;
        player.ticks++;
      }
      color("black");
      if (
        char(addWithCharCode("a", floor(player.ticks / 15) % 2), player.pos)
          .isColliding.rect.red
      ) {
        play("explosion");
        end();
      }
      const d = player.pos.distanceTo(kite.pos);
      if (d > stringDist) {
        const a = player.pos.angleTo(kite.pos);
        player.vel.addWithAngle(a, (d - stringDist) * 0.05);
        kite.vel.addWithAngle(a + PI, (d - stringDist) * 0.01);
        kite.pos.addWithAngle(a + PI, d - stringDist);
      }
      nextWindTicks -= input.isPressed ? 3 : 1;
      while (nextWindTicks < 0) {
        winds.push({
          pos: vec(-3, rnd(0, 87)),
          vel: vec(rnd(1, 2) * sd * (input.isPressed ? 2 : 1), 0),
        });
        nextWindTicks += 30 / sd;
      }
      color("light_cyan");
      remove(winds, (w) => {
        w.pos.add(w.vel);
        const c = char("c", w.pos).isColliding.rect;
        if (c.blue) {
          play("hit");
          kite.vel.add(w.vel);
          return true;
        }
        return w.pos.x > 203;
      });
      nextCoinDist -= scr;
      if (nextCoinDist < 0) {
        coins.push({
          pos: vec(203, rnd(30, 80)),
          vel: vec(rnd(1, sd) * -0.5, 0),
        });
        nextCoinDist += rnd(199, 299);
      }
      color("black");
      remove(coins, (c) => {
        c.pos.add(c.vel);
        c.pos.x -= scr;
        const cl = char("d", c.pos).isColliding;
        if (cl.rect.red) {
          return true;
        }
        if (cl.char.a || cl.char.b) {
          play("coin");
          addScore(clamp(ceil(player.vel.x * 5), 1, 99) * 50, c.pos);
          return true;
        }
        if (cl.char.c) {
          c.pos.x++;
        }
        if (c.pos.distanceTo(player.pos) < 24) {
          c.vel.addWithAngle(c.pos.angleTo(player.pos), sd);
          c.vel.mul(0.9);
        }
        return !c.pos.isInRect(-3, -3, 210, 93);
      });
      groundX = wrap(groundX - scr, -9, 209);
      color("light_black");
      rect(0, 90, 200, 10);
      color("white");
      rect(groundX, 90, 2, 10);
    }
    window.update = update;
  },
  lland() {
    title = "LLAND";

    description = `
    [Hold] Thrust up
    `;

    characters = [
      `
     llll
    l    l
     llll
     l  l
    l ll l
    ll  ll
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      theme: "pixel",
      seed: 6,
    };

    let mountains;
    let shipY, shipV;
    let offset;
    let mountainAppDist;
    let mountainIndex;
    let landingIndex;
    let landing;
    let landY;
    let shipCollision;
    let m;
    let isFirstLanded;

    function update() {
      if (!ticks) {
        mountains = times(9, (i) => {
          if (i === 4) {
            return { y: (landY = 49), c: "cyan" };
          } else {
            return { y: 90 - i, c: "red" };
          }
        });
        shipY = 30;
        shipV = offset = mountainAppDist = mountainIndex = landing = isFirstLanded = 0;
        landingIndex = 7;
      }
      mountains.map((m, i) => {
        color(m.c);
        rect(wrap(i * 13 + offset - 13, -13, 104), m.y, 13, 99);
      });
      color("green");
      shipCollision = char("a", 25, shipY);
      if (landing) {
        if (input.isJustPressed) {
          landing = 0;
        } else {
          return;
        }
      }
      offset -= difficulty;
      if ((mountainAppDist -= difficulty) < 0) {
        m = mountains[wrap(mountainIndex, 0, 9)];
        m.y =
          landingIndex > 7 || landingIndex === 1
            ? rnd(70, 90)
            : landingIndex === 0
            ? (landY = rnd(40, 70))
            : rnd(40, 90);
        landingIndex--;
        if (landingIndex < 0) {
          m.c = "cyan";
          landingIndex = 9;
        } else {
          m.c = "red";
        }
        mountainIndex++;
        mountainAppDist += 13;
      }
      if (isFirstLanded) {
        if (input.isJustPressed) {
          play("laser");
          shipV -= 0.4;
        }
        if (input.isPressed) {
          shipV -= 0.2;
          particle(24.5, shipY + 2, 1, 1, PI / 2, 1);
        }
      }
      shipV += 0.1;
      shipV *= 0.99;
      if (shipY < 0 && shipV < 0) {
        shipV *= -1;
      }
      shipY += shipV * difficulty;
      if (shipCollision.isColliding.rect.cyan) {
        play("select");
        particle(24.5, shipY);
        landing = ++score;
        shipV = 0;
        shipY = landY - 3;
        mountains.map((n) => (n.c = "red"));
        isFirstLanded = 1;
      }
      if (shipCollision.isColliding.rect.red) {
        play("explosion");
        end();
      }
      if (rect(-1, 0, 1, 99).isColliding.rect.cyan) {
        color("red");
        for (let y = landY - 4; y < 99; y += 7) {
          text("X", 2, y);
        }
        play("explosion");
        end();
      }
    }
    window.update = update;
  },
  numberball() {
    title = "NUMBER BALL";

    description = `
    [Hold]    Set angle
    [Release] Hit a shot
    `;

    characters = [];

    options = {
      viewSize: { x: 200, y: 60 },
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 8,
    };

    /**
     * @type {{
     * value: number, pos: Vector, vel: Vector,
     * state: "stay" | "flying" | "onFloor" | "removing" | "falling"
     * }[]}
     */
    let balls;
    let isAddingNextBall;
    /** @type {{value: number, x: number, width: number}[]} */
    let floors;
    let multiplier;
    let scrV;
    let scrVB;

    function update() {
      if (!ticks) {
        balls = [];
        isAddingNextBall = true;
        floors = [{ value: undefined, x: 0, width: 200 }];
        multiplier = 1;
        scrV = scrVB = 0;
      }
      const lf = floors[0];
      const lx = lf.x + lf.width;
      let scr = sqrt(difficulty) * 0.04 + scrV;
      scrV *= 0.9;
      scrVB = clamp(scrVB - 0.01, 0, 9);
      if (lx > 100) {
        scr += (lx - 100) * 0.1;
      }
      const ballMaxValue = clamp(difficulty * 2, 1, 9);
      let rx = 0;
      remove(floors, (f, i) => {
        f.x -= scr;
        color(i == 0 ? "light_red" : "light_green");
        rect(f.x, 50, f.width - 2, 10);
        rx = f.x + f.width;
        if (f.value != null) {
          color("red");
          text(`${f.value}`, f.x + 7, 55);
          let isRemoving = false;
          balls.forEach((b) => {
            if (
              b.state === "onFloor" &&
              b.pos.x > f.x - 3 &&
              b.pos.x < rx + 3 &&
              f.value === b.value
            ) {
              isRemoving = true;
            }
          });
          if (isRemoving) {
            play("coin");
            addScore(f.value * multiplier, f.x + 7, 50);
            if (multiplier < 16) {
              multiplier *= 2;
            }
            return true;
          }
        }
        if (i < floors.length - 1) {
          const rf = floors[i + 1];
          if (rx < rf.x + 2) {
            f.x += (rf.x - rx) * 0.1;
          } else {
            f.x = rf.x - f.width;
          }
        }
      });
      color("green");
      rect(0, 50, 20, 10);
      color("white");
      rect(20, 50, 13, 10);
      if (floors[0].x + floors[0].width < 30) {
        color("red");
        text("X", 33, 55);
        play("explosion");
        end();
      }
      if (rx < 200) {
        play("hit");
        floors.push({
          value: rndi(floor(ballMaxValue)) + 1,
          x: 200,
          width: rnd(20, 50),
        });
      }
      if (ticks > 30 && isAddingNextBall) {
        let value;
        for (let i = 0; i < 9; i++) {
          value = rndi(floor(ballMaxValue)) + 1;
          let isMatched = false;
          floors.forEach((f) => {
            if (f.value === value) {
              isMatched = true;
            }
          });
          if (isMatched) {
            break;
          }
        }
        play("laser");
        balls.push({
          value,
          pos: vec(10, 47),
          vel: vec(1, 0).rotate(-0.1),
          state: "stay",
        });
        isAddingNextBall = false;
      }
      remove(balls, (b) => {
        if (b.state === "removing") {
          return true;
        }
        if (b.state === "stay") {
          if (input.isJustPressed) {
            play("select");
          }
          if (input.isPressed) {
            b.vel.rotate(-0.01 * difficulty);
            color("black");
            line(vec(b.vel).mul(3).add(b.pos), vec(b.vel).mul(15).add(b.pos), 2);
          }
          if (input.isJustReleased || b.vel.angle < -PI * 0.47) {
            play("powerUp");
            if (multiplier > 1) {
              multiplier /= 2;
            }
            scrV = scrVB;
            scrVB++;
            b.vel.mul(5);
            b.state = "flying";
          }
        } else if (b.state === "flying") {
          b.vel.y += 0.1;
          b.vel.mul(0.99);
          b.pos.add(b.vel);
          if (b.pos.y > 47) {
            b.vel.y *= -0.5;
            b.vel.x *= 0.5;
            b.pos.y = 47;
            if (abs(b.vel.y) < 0.5) {
              b.state = "onFloor";
              isAddingNextBall = true;
            }
          }
        } else if (b.state === "onFloor") {
          b.vel.x *= 0.9;
          b.pos.x += b.vel.x;
          b.vel.y = 0;
          if (b.pos.x < 30) {
            b.state = "falling";
          }
        } else if (b.state === "falling") {
          b.vel.y += 0.1;
          b.pos.y += b.vel.y;
          if (b.pos.y > 63) {
            return true;
          }
        }
        if (b.state !== "stay" && b.state !== "falling") {
          b.pos.x -= scr;
          balls.forEach((ob) => {
            if (ob === b) {
              return;
            }
            if (ob.pos.distanceTo(b.pos) < 6) {
              b.vel.addWithAngle(ob.pos.angleTo(b.pos), ob.vel.length * 0.7);
              ob.vel.addWithAngle(b.pos.angleTo(ob.pos), b.vel.length * 0.7);
            }
          });
        }
        color("blue");
        text(`${b.value}`, b.pos);
        if (b.pos.x > 220 || b.pos.x < -20 || b.pos.y < -50) {
          if (b.state === "flying") {
            isAddingNextBall = true;
          }
          return true;
        }
      });
      color("black");
      text(`x${multiplier}`, 3, 10);
    }
    window.update = update;
  },
  pizzaarrow() {
    title = "PIZZA ARROW";

    description = `
    [Hold]
     Pull
    [Release]
     Release
    `;

    characters = [
      `
     r   r
    rrllll
     r   r
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 6,
    };

    /** @type {{from: number, to: number, angle: number, angleVel: number, y: number}} */
    let pizza;
    /** @type {{from: number, to: number, angle: number, pos: Vector}} */
    let pizzaPart;
    /** @type {{x: number, vx: number}} */
    let arrow;
    let arrowCount;
    let nextArrowCount;
    let nextPizzaTicks;
    let gameSpeed;
    let multiplier;

    function update() {
      if (!ticks) {
        pizza = undefined;
        arrow = undefined;
        arrowCount = nextArrowCount = 1;
        nextPizzaTicks = 16;
        gameSpeed = 1;
        multiplier = 1;
      }
      nextPizzaTicks--;
      if (nextPizzaTicks >= 0) {
        if (nextPizzaTicks <= 15) {
          if (nextPizzaTicks === 15) {
            pizza = {
              from: PI / 4,
              to: (PI / 4) * 7,
              angle: rnd(PI / 2),
              angleVel: 0.2,
              y: 0,
            };
          }
          pizza.y = 50 - nextPizzaTicks * 5;
          multiplier = 1;
        } else {
          pizza.y = (30 - nextPizzaTicks) * 5 + 50;
        }
      }
      color("yellow");
      const c = vec(30, pizza.y);
      const f = pizza.from + pizza.angle;
      const t = pizza.to + pizza.angle;
      arc(c, 20, 4, f, t);
      const lf = vec(c);
      const lt = vec(c);
      line(lf.addWithAngle(f, 5), lt.addWithAngle(f, 20), 4);
      lf.set(c);
      lt.set(c);
      line(lf.addWithAngle(t, 5), lt.addWithAngle(t, 20), 4);
      color("red");
      arc(30, pizza.y, 5, 4, f, t - PI * 2);
      pizza.angle += pizza.angleVel * gameSpeed;
      if (nextPizzaTicks < 0 && arrow == null && input.isPressed) {
        play("select");
        arrow = { x: 80, vx: 1 };
        arrowCount--;
      }
      if (nextPizzaTicks < 0) {
        color("black");
        times(arrowCount, (i) => {
          char("a", 95, 40 - i * 3);
        });
        text(`x${multiplier}`, 3, 10);
      }
      if (arrow != null) {
        if (input.isPressed) {
          gameSpeed += (0.05 - gameSpeed) * 0.1;
        }
        if (input.isJustReleased || arrow.x > 90) {
          play("laser");
          arrow.vx = -5;
        }
        if (arrow.vx < 0) {
          gameSpeed += (1 - gameSpeed) * 0.2;
        }
        if (arrow.x > 70) {
          color("light_black");
          line(80, 30, arrow.x + 4, 51, 2);
          line(80, 70, arrow.x + 4, 51, 2);
        }
        arrow.x += arrow.vx * gameSpeed;
        color("black");
        const c = char("a", arrow.x, 50).isColliding.rect;
        if (c.yellow) {
          play("hit");
          const a = wrap(-pizza.angle, 0, PI * 2);
          if (a > pizza.from && a < pizza.to) {
            let sa;
            if (a - pizza.from > pizza.to - a) {
              sa = pizza.to - a;
              pizzaPart = {
                from: a,
                to: pizza.to,
                angle: pizza.angle,
                pos: vec(30, 50),
              };
              pizza.to = a;
            } else {
              sa = a - pizza.from;
              pizzaPart = {
                from: pizza.from,
                to: a,
                angle: pizza.angle,
                pos: vec(30, 50),
              };
              pizza.from = a;
            }
            play("coin");
            addScore(ceil(sa * 100 * multiplier), 40, 50);
            multiplier++;
          }
          arrow = undefined;
          if (arrowCount === 0) {
            play("powerUp");
            nextArrowCount++;
            arrowCount = nextArrowCount;
            nextPizzaTicks = 30;
          }
        } else if (c.red) {
          play("explosion");
          arrow = undefined;
          end();
        }
      }
      if (pizzaPart != null) {
        pizzaPart.pos.add(-5, 3);
        color("light_yellow");
        const c = vec(pizzaPart.pos);
        const f = pizzaPart.from + pizzaPart.angle;
        const t = pizzaPart.to + pizzaPart.angle;
        arc(c, 20, 4, f, t);
        const lf = vec(c);
        const lt = vec(c);
        line(lf.addWithAngle(f, 5), lt.addWithAngle(f, 20), 4);
        lf.set(c);
        lt.set(c);
        line(lf.addWithAngle(t, 5), lt.addWithAngle(t, 20), 4);
        if (pizzaPart.pos.x < -20) {
          pizzaPart = undefined;
        }
      }
    }
    window.update = update;
  },
  reflector() {
    title = "REFLECTOR";

    description = `
    [Tap]
     Turn
    [Hold]
     Enforce
     reflector
    `;

    characters = [
      `
    y cc y
     cccc
    llllll
    lllll
     l l
    `,
      `
    y cc y
     cccc
    llllll
     lllll
      l l
    `,
      `
     rrr
    rrrrr
    rrrrrr
    lwlwll
     lwll
    `,
      `
     rrr
    rrrrr
    rrrrrr
    llwlwl
     llwl
    `,
    ];

    options = {
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 2,
    };

    /** @type {{pos: Vector, vx: number, angle: number, power: number}} */
    let ufo;
    /**
     * @type {{
     * pos: Vector, vx: number, angle: number, angleVel: number, speed: number
     * fireTicks: number, fireInterval: number, fireSpeed: number
     * }[]}
     */
    let tanks;
    let nextTankTicks;
    /** @type {{pos: Vector, vel: Vector}[]} */
    let bullets;
    /** @type {{pos: Vector, radius: number, ticks: number, duration: number}[]} */
    let explosions;
    let multiplier;

    function update() {
      if (!ticks) {
        ufo = { pos: vec(40, 9), vx: 1, angle: 0, power: 0 };
        tanks = [];
        nextTankTicks = 0;
        bullets = [];
        explosions = [];
        multiplier = 1;
      }
      color("light_black");
      rect(0, 90, 100, 10);
      if (
        input.isJustPressed ||
        (ufo.pos.x < 3 && ufo.vx < 0) ||
        (ufo.pos.x > 97 && ufo.vx > 0)
      ) {
        play("select");
        ufo.vx *= -1;
      }
      if (input.isPressed) {
        ufo.power += (1 - ufo.power) * 0.05;
      } else {
        ufo.power *= 0.9;
      }
      ufo.pos.x += ufo.vx * sqrt(difficulty) * (input.isPressed ? 0.5 : 1) * 0.5;
      if (!input.isPressed) {
        ufo.angle = clamp(
          ufo.angle - ufo.vx * sqrt(difficulty) * 0.07,
          -PI / 4,
          PI / 4
        );
      }
      color("black");
      char(addWithCharCode("a", floor(ticks / 15) % 2), ufo.pos);
      color("blue");
      bar(
        vec(ufo.pos).addWithAngle(ufo.angle + PI / 2, 6),
        9 - ufo.power * 9,
        3 + ufo.power * 3,
        ufo.angle
      );
      if (tanks.length === 0) {
        nextTankTicks = 0;
      }
      nextTankTicks--;
      if (nextTankTicks < 0) {
        const vx = rnd() < 0.5 ? -1 : 1;
        const fireInterval = rnd(200, 300) / difficulty;
        const av = rnd(1, 5);
        tanks.push({
          pos: vec(vx > 0 ? -3 : 103, 87),
          vx,
          angle: -PI / 2,
          angleVel: av * 0.002,
          speed: (0.1 / sqrt(av)) * sqrt(difficulty),
          fireTicks: fireInterval,
          fireInterval,
          fireSpeed: rnd(1, 1.5) * sqrt(difficulty),
        });
        nextTankTicks = rnd(60, 80) / sqrt(difficulty);
      }
      color("light_red");
      if (explosions.length === 0) {
        multiplier = 1;
      }
      remove(explosions, (e) => {
        e.ticks--;
        const r = e.radius * sin((e.ticks / e.duration) * PI);
        arc(e.pos, r);
        return e.ticks < 0;
      });
      color("black");
      remove(tanks, (t) => {
        t.pos.x += t.vx * t.speed;
        const ta = t.pos.angleTo(ufo.pos);
        if (abs(ta) < t.angleVel) {
          t.angle = ta;
        } else if (ta < t.angle) {
          t.angle -= t.angleVel;
        } else {
          t.angle += t.angleVel;
        }
        bar(t.pos, 3, 2, t.angle, -0.5);
        if (
          char(addWithCharCode("c", floor(ticks / 25) % 2), t.pos, {
            mirror: { x: t.vx < 0 ? -1 : 1 },
          }).isColliding.rect.light_red
        ) {
          play("powerUp");
          addScore(multiplier, t.pos);
          multiplier++;
          particle(t.pos);
          return true;
        }
        t.fireTicks--;
        if (t.fireTicks < 0) {
          play("laser");
          bullets.push({
            pos: vec(t.pos),
            vel: vec(t.fireSpeed, 0).rotate(t.angle),
          });
          t.fireTicks = t.fireInterval;
        }
        return t.pos.x < -3 || t.pos.x > 103;
      });
      remove(bullets, (b) => {
        b.pos.add(b.vel);
        color(b.vel.y < 0 ? "red" : "purple");
        const c = bar(b.pos, 4, 3, b.vel.angle).isColliding;
        if (b.vel.y < 0) {
          if (c.rect.blue) {
            play("coin");
            particle(b.pos, 9, 1 + ufo.power * 2, ufo.angle + PI / 2, PI / 8);
            const ra = b.vel.angle - ufo.angle;
            const a = b.vel.angle;
            const s = b.vel.length * (1 + ufo.power * 4);
            b.vel.set().addWithAngle(a - ra * 2, s);
            b.pos.addWithAngle(a - ra * 2, s * 2);
            if (b.pos.y < 20) {
              b.pos.y = 20;
            }
          } else if (c.char.a || c.char.b) {
            play("lucky");
            end();
          }
        }
        if (b.vel.y > 0 && (c.char.c || c.char.d || c.rect.light_black)) {
          play("explosion");
          const s = b.vel.length / sqrt(difficulty);
          const radius = s * s;
          const duration = sqrt(radius) * 9;
          explosions.push({
            pos: b.pos,
            radius,
            ticks: duration,
            duration,
          });
          return true;
        }
        return !b.pos.isInRect(-3, -3, 106, 106);
      });
      color("light_black");
      rect(0, 90, 100, 10);
    }
    window.update = update;
  },
  snake1() {
    title = "SNAKE 1";

    description = `
    [Tap] Turn
    `;

    characters = [];

    options = {
      theme: "crt",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 9,
    };

    /** @type { {pos: Vector, angle: number, rotation: number} } */
    let head;
    let headMoveTicks;
    let isHeadGettingDollar;
    let isHeadTurning;
    /** @type { Vector[] } */
    let bodies;
    /** @type { Vector[] } */
    let dollars;
    let wallChars;
    let edgeWallChars;
    const angleOfs = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    const headChar = [">", "v", "<", "^"];

    function update() {
      if (!ticks) {
        color("green");
        head = { pos: vec(8, 8), angle: 0, rotation: 1 };
        headMoveTicks = 0;
        isHeadGettingDollar = false;
        isHeadTurning = false;
        bodies = times(4, (i) => vec(4 + i, 8));
        dollars = [vec(12, 8)];
        wallChars = times(16, () => "#").join("");
        edgeWallChars = `#${times(14, () => " ").join("")}#`;
      }
      text(wallChars, 3, 9);
      for (let y = 1; y <= 13; y++) {
        text(edgeWallChars, 3, 9 + y * 6);
      }
      text(wallChars, 3, 9 + 14 * 6);
      if (!isHeadTurning && input.isJustPressed) {
        play("select");
        isHeadTurning = true;
      }
      headMoveTicks--;
      if (headMoveTicks < 0) {
        play("laser");
        if (!isHeadGettingDollar) {
          bodies.shift();
        } else {
          isHeadGettingDollar = false;
        }
        bodies.push(vec(head.pos));
        if (isHeadTurning) {
          head.angle = wrap(head.angle + head.rotation, 0, 4);
          isHeadTurning = false;
        }
        const ao = angleOfs[head.angle];
        head.pos.add(ao[0], ao[1]);
        headMoveTicks = 20 / difficulty;
      }
      bodies.forEach((b) => {
        text("o", b.x * 6 + 3, b.y * 6 + 3);
      });
      const c = text(
        headChar[wrap(head.angle + head.rotation, 0, 4)],
        head.pos.x * 6 + 3,
        head.pos.y * 6 + 3
      ).isColliding.text;
      if (c.o || c["#"]) {
        play("explosion");
        color("white");
        rect(head.pos.x * 6, head.pos.y * 6, 6, 6);
        color("green");
        text("X", head.pos.x * 6 + 3, head.pos.y * 6 + 3);
        end();
      }
      let ig = false;
      dollars = dollars.filter((d) => {
        const c = text("$", d.x * 6 + 3, d.y * 6 + 3).isColliding.text;
        if (c.v || c[">"] || c["<"] || c["^"]) {
          ig = true;
          return false;
        }
        return true;
      });
      if (ig) {
        play("coin");
        addScore(1);
        isHeadGettingDollar = true;
        head.rotation *= -1;
        color("transparent");
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 99; j++) {
            let x = rndi(2, 14);
            let y = rndi(3, 14);
            const c = text("$", x * 6 + 3, y * 6 + 3).isColliding.text;
            if (c.v || c[">"] || c["<"] || c["^"] || c.o) {
            } else {
              dollars.push(vec(x, y));
              break;
            }
          }
        }
        color("green");
      }
    }
    window.update = update;
  },
  swingby() {
    title = "SWINGBY";

    description = `
    [Hold]
     Turn right
    `;

    characters = [];

    options = {
      theme: "dark",
      isPlayingBgm: true,
      isReplayEnabled: true,
      seed: 70,
    };

    /** @type {{pos: Vector, screenPos: Vector, radius: number}[]} */
    let stars;
    /** @type {Vector} */
    let starAddPos;
    /** @type {{pos: Vector, vel: Vector}} */
    let ship;
    let hitCount;
    let shipScreenPos;
    /** @type {{pos: Vector, velRatio: number}[]} */
    let backStars;

    function update() {
      if (!ticks) {
        stars = [{ pos: vec(), screenPos: vec(), radius: 20 }];
        starAddPos = vec();
        times(20, () => {
          addStar(starAddPos, 150, -PI, PI);
        });
        stars.shift();
        ship = { pos: vec(), vel: vec() };
        hitCount = 0;
        shipScreenPos = vec(50, 50);
        backStars = times(30, () => {
          return { pos: vec(rnd(99), rnd(99)), velRatio: -rnd(0.05, 0.2) };
        });
      }
      color("light_black");
      backStars.forEach((s) => {
        s.pos.add(vec(ship.vel).mul(s.velRatio));
        if (s.pos.x < 0 || s.pos.x > 99) {
          s.pos.y = rnd(99);
        }
        if (s.pos.y < 0 || s.pos.y > 99) {
          s.pos.x = rnd(99);
        }
        s.pos.wrap(0, 100, 0, 100);
        rect(s.pos, 1, 1);
      });
      box(vec(ship.pos).mul(-1).add(shipScreenPos).clamp(-3, 103, -3, 103), 10);
      color("black");
      remove(stars, (s) => {
        const d = s.pos.distanceTo(ship.pos);
        const r = s.radius;
        ship.vel.addWithAngle(
          ship.pos.angleTo(s.pos),
          (difficulty * r * 0.01) / clamp(d - r, 2, 99)
        );
        if (d < 99 + r) {
          s.screenPos.set(s.pos).sub(ship.pos).add(shipScreenPos);
          arc(s.screenPos, r - 2, 5);
        } else {
          s.screenPos.set(999, 999);
        }
        return d > 150;
      });
      if (starAddPos.distanceTo(ship.pos) > 50) {
        const a = starAddPos.angleTo(ship.pos);
        starAddPos.set(ship.pos);
        times(5, () => {
          addStar(vec(starAddPos).addWithAngle(a, 100), 70, a - PI / 2, a + PI / 2);
        });
      }
      ship.vel.mul(1 - 0.01 / difficulty);
      shipScreenPos
        .set(50, 50)
        .addWithAngle(
          ship.vel.angle + PI,
          clamp(sqrt(ship.vel.length) * 19, 1, 30)
        );
      if (input.isPressed) {
        play("laser");
        const a = ship.vel.angle + PI / 2;
        ship.vel.addWithAngle(a, difficulty * 0.05);
        particle(shipScreenPos, 1, 2, a + PI, PI / 8);
      }
      const a = ship.vel.angle;
      ship.vel.addWithAngle(a, difficulty * 0.01);
      particle(shipScreenPos, 0.5, 1, a + PI, PI / 8);
      ship.pos.add(ship.vel);
      if (bar(shipScreenPos, 3, 3, ship.vel.angle).isColliding.rect.black) {
        play("hit");
        ship.vel.mul(1 - 0.01 * difficulty);
        hitCount += 4 * difficulty;
        particle(shipScreenPos, 3, hitCount * 0.1);
        if (hitCount > 99) {
          play("explosion");
          end();
        }
      } else {
        if (hitCount > 0) {
          hitCount -= difficulty;
        }
      }
      score = floor(ship.pos.length);

      function addStar(c, r, af, at) {
        for (let i = 0; i < 99; i++) {
          const pos = vec(c).addWithAngle(rnd(af, at), rnd(r));
          const radius = rnd(5, 15);
          let hasSpace = true;
          stars.forEach((s) => {
            if (hasSpace && s.pos.distanceTo(pos) < s.radius + radius + 30) {
              hasSpace = false;
            }
          });
          if (hasSpace) {
            stars.push({ pos, screenPos: vec(), radius });
            break;
          }
        }
      }
    }
    window.update = update;
  },
};
