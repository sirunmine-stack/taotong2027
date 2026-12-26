
import {
    auth,
    db,
    authReady,
    isAdminUser,
    onAuthStateChanged,
    doc,
    getDoc,
    onSnapshot,
    runTransaction
} from "./firebase-config.js";

/* ==========================================
   TAOTONG ROYAL FORTUNE 2027
   ROYAL BONUS — LUCKY DRAW V1.0
========================================== */

const ROOM_KEY = "taotong2027_online_room";

const $ = id => document.getElementById(id);

const fmt = n => String(n).padStart(2, "0");

const validRoom = id =>
    /^[A-Za-z0-9_-]{1,100}$/.test(id || "");

const pause = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

const urlRoom = new URLSearchParams(
    location.search
).get("room");

/* ==========================================
   RANDOM NUMBER
========================================== */

function randomNumber(items) {

    if (!items.length) {
        throw Error("ไม่มีผู้มีสิทธิ์รับรางวัล");
    }

    const limit =
        4294967296 - (4294967296 % items.length);

    const b = new Uint32Array(1);

    do {

        crypto.getRandomValues(b);

    } while (b[0] >= limit);

    return items[b[0] % items.length];
}

/* ==========================================
   EXCLUDE PREVIOUS WINNERS
========================================== */

function remaining(numbers, winners) {

    return numbers.filter(
        n => !winners.some(w => w.number === n)
    );

}

/* ==========================================
   CALCULATE WHEEL ROTATION
========================================== */

function targetAngle(start, index, count) {

    const center =
        (index + .5) * 360 / count;

    const normalized =
        ((start % 360) + 360) % 360;

    const target =
        (360 - center) % 360;

    return start
        + 360 * 6
        + (target - normalized + 360) % 360;

}

/* ==========================================
   CONNECT ADMIN COMPLETED SCREEN
========================================== */

function attachAdminLink() {

    const insert = () => {

        const restart =
            $("restartGameButton");

        if (
            !restart ||
            $("taotongBonusLink")
        ) return;

        const a =
            document.createElement("a");

        a.id = "taotongBonusLink";

        a.className = "royal-button";

        a.style.cssText = `
            display: block;
            width: fit-content;
            margin: 18px auto;
            text-decoration: none;
            text-align: center;
        `;

        a.href =
            "./lucky-draw.html";

        a.textContent =
            "✦ ไปหมุนวงล้อรางวัลพิเศษ ✦";

        restart.before(a);

    };

    insert();

    new MutationObserver(insert)
        .observe(document.body, {

            childList: true,
            subtree: true

        });

}

/* ==========================================
   PLAYER MOBILE NOTIFICATION
========================================== */

function attachPlayerNotice() {

    if (!validRoom(urlRoom)) return;

    const roomRef =
        doc(db, "games", urlRoom);

    let unsubRoom;
    let unsubPlayer;
    let ownNumber;
    let wins = [];

    const render = () => {

        const mine = wins.find(
            w => w.number === ownNumber
        );

        let card =
            $("taotongBonusNotice");

        if (!mine) {

            card?.remove();

            return;

        }

        if (!card) {

            card =
                document.createElement("section");

            card.id =
                "taotongBonusNotice";

            card.style.cssText = `
                max-width: 480px;
                margin: 20px auto;
                padding: 22px;
                border: 2px solid #efc76d;
                border-radius: 20px;
                background: linear-gradient(
                    135deg,
                    #762943,
                    #24112e
                );
                color: #ffe8a3;
                text-align: center;
                box-shadow: 0 0 24px #eaba4866;
                font-family: 'Noto Sans Thai', sans-serif;
            `;

            card.setAttribute(
                "role",
                "status"
            );

            const anchor =
                $("resultScreen");

            if (anchor) {

                anchor.append(card);

            } else {

                document.body.append(card);

            }

        }

        card.replaceChildren();

        const title =
            document.createElement("h2");

        title.textContent =
            "🎉 ท่านคือผู้โชคดี!";

        title.style.color =
            "#ffe28a";

        const detail =
            document.createElement("p");

        detail.textContent =
            "หมายเลข " +
            fmt(mine.number) +
            " ได้รับ " +
            mine.name;

        detail.style.color =
            "#fff3c7";

        card.append(
            title,
            detail
        );

    };

    onAuthStateChanged(auth, user => {

        unsubRoom?.();
        unsubPlayer?.();

        ownNumber = null;
        wins = [];

        render();

        if (!user) return;

        unsubRoom = onSnapshot(

            roomRef,

            snapshot => {

                wins =
                    snapshot.data()
                    ?.luckyDraw
                    ?.winners || [];

                render();

            },

            error =>
                console.warn(
                    "Bonus room:",
                    error.code
                )

        );

        unsubPlayer = onSnapshot(

            doc(
                roomRef,
                "players",
                user.uid
            ),

            snapshot => {

                ownNumber =
                    snapshot.data()?.playerNumber;

                render();

            },

            error =>
                console.warn(
                    "Bonus player:",
                    error.code
                )

        );

    });

}

/* ==========================================
   ROYAL BONUS MAIN CONTROLLER
========================================== */

async function runBonus() {

    const spin = $("spin");

    const canvas = $("wheel");

    const ctx =
        canvas.getContext("2d");

    const fields = [

        $("prize1"),
        $("prize2")

    ];

    let roomRef;
    let stateRef;

    let numbers = [];

    let currentRoom;
    let currentState;

    let busy = false;

    let angle = 0;

    let wheelNumbers = [];

    let ready = false;

    const showError = error => {

        $("error").textContent =
            error.message || String(error);

        console.error(error);

    };

    const clearError = () => {

        $("error").textContent = "";

    };

    const saved = () =>
        currentRoom?.luckyDraw || {

            prizes: null,
            winners: []

        };

    /* ======================================
       DRAW WHEEL
    ====================================== */

    const paint = nums => {

        wheelNumbers = nums.slice();

        const r = 449;

        const c = 450;

        const count = nums.length;

        ctx.clearRect(
            0, 0, 900, 900
        );

        if (!count) {

            ctx.fillStyle = "#381a3c";

            ctx.beginPath();

            ctx.arc(
                c,
                c,
                r,
                0,
                Math.PI * 2
            );

            ctx.fill();

            return;

        }

        const colors = [

            "#9c244a",
            "#40173e",
            "#d49e3c",
            "#681b45"

        ];

        for (let i = 0; i < count; i++) {

            const from =
                -Math.PI / 2 +
                i * 2 * Math.PI / count;

            const to =
                from + 2 * Math.PI / count;

            const mid =
                (from + to) / 2;

            const fill =
                ctx.createRadialGradient(
                    c,
                    c,
                    80,
                    c,
                    c,
                    r
                );

            fill.addColorStop(
                0,
                "#33152f"
            );

            fill.addColorStop(
                1,
                colors[i % 4]
            );

            ctx.beginPath();

            ctx.moveTo(c, c);

            ctx.arc(
                c,
                c,
                r,
                from,
                to
            );

            ctx.closePath();

            ctx.fillStyle = fill;

            ctx.fill();

            ctx.strokeStyle =
                "#f2cf74";

            ctx.lineWidth =
                count > 30 ? 1.5 : 3;

            ctx.stroke();

            ctx.save();

            ctx.translate(c, c);

            ctx.rotate(mid + Math.PI / 2);

            ctx.font =
                "900 " +
                (
                    count > 35 ? 24 :
                    count > 20 ? 31 :
                    count > 12 ? 38 : 54
                ) +
                "px Cinzel, Georgia, serif";

            ctx.textAlign = "center";

            ctx.textBaseline = "middle";

            ctx.fillStyle = "#fff5d2";

            ctx.shadowColor = "#1b0c20";

            ctx.shadowBlur = 4;

            ctx.fillText(
                fmt(nums[i]),
                0,
                -r * .77
            );

            ctx.restore();

        }

        ctx.beginPath();

        ctx.arc(
            c,
            c,
            r - 7,
            0,
            Math.PI * 2
        );

        ctx.strokeStyle =
            "#ffe49a";

        ctx.lineWidth = 8;

        ctx.stroke();

    };

    /* ======================================
       UPDATE INTERFACE
    ====================================== */

    const update = () => {

        const data = saved();

        const wins =
            data.winners || [];

        const pending =
            currentState?.bonusPending;

        if (data.prizes) {

            fields.forEach((field, i) => {

                field.value =
                    data.prizes[i];

            });

        }

        fields.forEach(field => {

            field.disabled =
                !ready ||
                busy ||
                Boolean(data.prizes) ||
                Boolean(pending);

        });

        fields.forEach((field, i) => {

            $("name" + (i + 1)).textContent =
                field.value.trim() ||
                "รางวัลพิเศษที่ " + (i + 1);

            $("winner" + (i + 1)).textContent =
                wins[i]
                    ? fmt(wins[i].number)
                    : "—";

        });

        spin.disabled =
            !ready ||
            busy ||
            wins.length >= 2;

        spin.textContent =

            wins.length >= 2

                ? "✦ ครบทั้งสองรางวัลแล้ว ✦"

                : pending

                    ? "✦ หมุนต่อจากรอบเดิม ✦"

                    : "✦ หมุนวงล้อรางวัลที่ " +
                      (wins.length + 1) +
                      " ✦";

        if (!busy) {

            const next =
                remaining(numbers, wins);

            if (

                wins.length < 2 &&

                !$("result").textContent &&

                next.join() !== wheelNumbers.join()

            ) {

                angle = 0;

                canvas.style.transform =
                    "rotate(0deg)";

                paint(next);

            } else if (

                wins.length === 2 &&
                !wheelNumbers.length

            ) {

                paint(numbers);

            }

            $("message").textContent =

                ready

                    ? (

                        wins.length >= 2

                            ? "บันทึกผลทั้งสองรางวัลเรียบร้อย"

                            : pending

                                ? "พบการหมุนค้างอยู่ สามารถดำเนินการต่อได้"

                                : "เหลือผู้มีสิทธิ์ " +
                                  next.length +
                                  " หมายเลข"

                    )

                    : "ยังไม่พร้อมเปิดวงล้อ";

        }

    };

    fields.forEach(field =>

        field.addEventListener(
            "input",
            update
        )

    );

    paint([]);

    /* ======================================
       VALIDATE GAME AND ADMIN
    ====================================== */

    const check = (room, state) => {

        if (

            !isAdminUser(auth.currentUser) ||

            room.adminUid !==
                auth.currentUser.uid

        ) {

            throw Error(
                "เฉพาะแอดมินเจ้าของห้องเท่านั้น"
            );

        }

        if (

            room.status !== "completed" ||

            state.phase !== "completed" ||

            state.completedPlayers?.length !==
                room.totalPlayers ||

            room.joinedPlayers !==
                room.totalPlayers

        ) {

            throw Error(
                "กรุณาเล่นเซียมซีให้ครบและกดปิดพิธีมหามงคลก่อน"
            );

        }

        const ns = state.numbers;

        if (

            !Array.isArray(ns) ||

            ns.length !== room.totalPlayers ||

            ns.length < 2 ||

            new Set(ns).size !== ns.length ||

            ns.some(

                n =>
                    !Number.isInteger(n) ||
                    n < 1 ||
                    n > room.totalPlayers

            )

        ) {

            throw Error(
                "ข้อมูลหมายเลขในห้องไม่ถูกต้อง"
            );

        }

        return ns.slice().sort(
            (a, b) => a - b
        );

    };

    /* ======================================
       GOLD CONFETTI
    ====================================== */

    const celebrate = () => {

        if (

            matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches

        ) return;

        const colors = [

            "#ffd76f",
            "#fff5c2",
            "#ae3656",
            "#7de6db"

        ];

        for (let i = 0; i < 85; i++) {

            const particle =
                document.createElement("i");

            particle.className =
                "confetti";

            particle.style.cssText = `

                left: ${Math.random() * 100}%;

                width: ${5 + Math.random() * 7}px;

                height: 13px;

                background: ${colors[i % 4]};

                animation-delay: ${Math.random() * .7}s;

            `;

            $("confetti").append(
                particle
            );

            setTimeout(
                () => particle.remove(),
                4500
            );

        }

    };

    /* ======================================
       LOAD FIREBASE DATA
    ====================================== */

    const refresh = async () => {

        const [roomSnapshot, stateSnapshot] =
            await Promise.all([

                getDoc(roomRef),

                getDoc(stateRef)

            ]);

        if (

            !roomSnapshot.exists() ||

            !stateSnapshot.exists()

        ) {

            throw Error(
                "ไม่พบห้องเกมหรือข้อมูลเซียมซี"
            );

        }

        currentRoom =
            roomSnapshot.data();

        currentState =
            stateSnapshot.data();

        numbers = check(
            currentRoom,
            currentState
        );

        ready = true;

        $("roomInfo").textContent =

            "ห้อง " +

            roomRef.id +

            " • ผู้เล่น " +

            numbers.length +

            " คน";

        update();

    };

    /* ======================================
       RESERVE WINNER BEFORE SPIN
    ====================================== */

    const reserve = async (round, prizes) =>

        runTransaction(db, async transaction => {

            const r =
                await transaction.get(roomRef);

            const s =
                await transaction.get(stateRef);

            if (!r.exists() || !s.exists()) {

                throw Error("ไม่พบห้องเกม");

            }

            const rd = r.data();

            const sd = s.data();

            const ns = check(rd, sd);

            const data = rd.luckyDraw || {

                prizes,

                winners: []

            };

            if (

                data.winners.length !== round ||

                round >= 2

            ) {

                throw Error(
                    "รางวัลรอบนี้ถูกสุ่มแล้ว กรุณาลองใหม่"
                );

            }

            if (sd.bonusPending) {

                if (

                    sd.bonusPending.round !== round

                ) {

                    throw Error(
                        "พบข้อมูลรางวัลค้างผิดรอบ"
                    );

                }

                return sd.bonusPending;

            }

            const pick = {

                round,

                number: randomNumber(

                    remaining(
                        ns,
                        data.winners
                    )

                ),

                name: data.prizes[round]

            };

            transaction.update(

                stateRef,

                {
                    bonusPending: pick
                }

            );

            transaction.update(

                roomRef,

                {
                    luckyDraw: data
                }

            );

            return pick;

        });

    /* ======================================
       REVEAL WINNER AND SAVE RESULT
    ====================================== */

    const reveal = async pick =>

        runTransaction(db, async transaction => {

            const r =
                await transaction.get(roomRef);

            const s =
                await transaction.get(stateRef);

            if (!r.exists() || !s.exists()) {

                throw Error("ไม่พบห้องเกม");

            }

            const rd = r.data();

            const sd = s.data();

            check(rd, sd);

            const data = rd.luckyDraw;

            if (!data) {

                throw Error(
                    "ไม่พบข้อมูลรางวัล"
                );

            }

            if (

                data.winners[pick.round]?.number ===
                    pick.number

            ) return;

            if (

                data.winners.length !== pick.round ||

                sd.bonusPending?.number !== pick.number ||

                sd.bonusPending?.round !== pick.round ||

                data.winners.some(

                    w => w.number === pick.number

                )

            ) {

                throw Error(
                    "ผลรางวัลเปลี่ยนแล้ว"
                );

            }

            transaction.update(

                roomRef,

                {

                    luckyDraw: {

                        prizes: data.prizes,

                        winners: [

                            ...data.winners,

                            pick

                        ]

                    }

                }

            );

            transaction.update(

                stateRef,

                {

                    bonusPending: null

                }

            );

        });

    /* ======================================
       SPIN ACTION
    ====================================== */

    spin.onclick = async () => {

        if (

            !ready ||

            busy ||

            saved().winners.length >= 2

        ) return;

        clearError();

        busy = true;

        update();

        $("result").textContent = "";

        try {

            const names = fields.map(

                (field, i) =>

                    field.value.trim() ||

                    "รางวัลพิเศษที่ " + (i + 1)

            );

            const round =
                saved().winners.length;

            const pick =
                await reserve(round, names);

            const candidates =
                remaining(

                    numbers,

                    saved().winners.slice(0, round)

                );

            const index =
                candidates.indexOf(pick.number);

            if (index < 0) {

                throw Error(
                    "ไม่พบหมายเลขที่สุ่มได้"
                );

            }

            if (

                candidates.join() !==
                    wheelNumbers.join()

            ) {

                angle = 0;

                canvas.style.transform =
                    "rotate(0deg)";

            }

            paint(candidates);

            const target = targetAngle(

                angle,

                index,

                candidates.length

            );

            const duration = matchMedia(

                "(prefers-reduced-motion: reduce)"

            ).matches ? 120 : 5600;

            $("message").textContent =
                "โชคชะตากำลังเลือกผู้โชคดี…";

            if (canvas.animate) {

                const animation = canvas.animate(

                    [

                        {
                            transform:
                                "rotate(" + angle + "deg)"
                        },

                        {
                            transform:
                                "rotate(" + target + "deg)"
                        }

                    ],

                    {

                        duration,

                        easing:
                            "cubic-bezier(.12,.72,.15,1)",

                        fill:
                            "forwards"

                    }

                );

                await animation.finished;

                canvas.style.transform =
                    "rotate(" + target + "deg)";

                animation.cancel();

            } else {

                canvas.style.transform =
                    "rotate(" + target + "deg)";

                await pause(duration);

            }

            angle = target;

            await reveal(pick);

            $("result").textContent =

                "ยินดีด้วย! หมายเลข " +

                fmt(pick.number);

            celebrate();

            await refresh();

        } catch (error) {

            showError(error);

            try {

                await refresh();

            } catch (refreshError) {

                ready = false;

                showError(refreshError);

            }

        } finally {

            busy = false;

            update();

        }

    };

    /* ======================================
       INITIALIZE FIREBASE
    ====================================== */

    try {

        await authReady;

        if (!isAdminUser(auth.currentUser)) {

            throw Error(
                "กรุณาเข้าสู่ระบบผ่านหน้า Admin ก่อน"
            );

        }

        const id =

            urlRoom ||

            localStorage.getItem(ROOM_KEY);

        if (!validRoom(id)) {

            throw Error(
                "ไม่พบห้องของแอดมิน กรุณากลับไปเปิดเกมเดิม"
            );

        }

        roomRef = doc(
            db,
            "games",
            id
        );

        stateRef = doc(

            roomRef,

            "private",

            "gameState"

        );

        await refresh();

        /* REALTIME ROOM UPDATE */

        onSnapshot(

            roomRef,

            snapshot => {

                if (!snapshot.exists()) {

                    ready = false;

                    update();

                    return;

                }

                if (!busy) {

                    currentRoom =
                        snapshot.data();

                    update();

                }

            },

            showError

        );

        /* REALTIME PRIVATE STATE UPDATE */

        onSnapshot(

            stateRef,

            snapshot => {

                if (!busy && snapshot.exists()) {

                    currentState =
                        snapshot.data();

                    update();

                }

            },

            showError

        );

    } catch (error) {

        ready = false;

        showError(error);

        update();

    }

}

/* ==========================================
   ROUTE CONTROLLER
========================================== */

if (document.body.hasAttribute("data-lucky-page")) {

    runBonus();

} else if (

    location.pathname.endsWith("/admin.html")

) {

    attachAdminLink();

} else if (

    location.pathname.endsWith("/player.html")

) {

    attachPlayerNotice();

}

/* ==========================================
   END — ROYAL BONUS V1.0
========================================== */
