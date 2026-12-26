
import {
    auth,
    db,
    authReady,
    isAdminUser,
    onAuthStateChanged,
    collection,
    doc,
    getDoc,
    getDocs,
    onSnapshot,
    runTransaction,
    serverTimestamp
} from "./firebase-config.js";

/* ==========================================
   TAOTONG ROYAL FORTUNE 2027
   ONLINE GAME ENGINE V1.0
========================================== */

const $ = id => document.getElementById(id);

const ROOM_KEY = "taotong2027_online_room";

const delay = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

const formatNumber = number =>
    String(number).padStart(2, "0");

const randomItem = items =>
    items[Math.floor(Math.random() * items.length)];

let roomRef = null;
let stateRef = null;
let game = null;
let busy = false;
let unsubscribe = null;

/* ==========================================
   GAME INTERFACE
========================================== */

function createGameScreen() {

    if ($("fortuneGameScreen")) return;

    const section = document.createElement("section");

    section.id = "fortuneGameScreen";
    section.className = "royal-card hidden";

    section.style.cssText = `
        max-width:1000px;
        margin:30px auto;
        text-align:center;
    `;

    section.innerHTML = `

        <div id="gameRoundLabel"
             style="color:#FFE5A3;font-family:Cinzel">
        </div>

        <h1 id="gameHeading"
            class="royal-title">
        </h1>

        <p id="gameMessage"
           class="fortune-description">
        </p>

        <div id="gamePlayerNumber"
             class="lucky-number"
             style="font-size:90px">
        </div>

        <div id="gameCylinderStage"
             class="fortune-stage"
             style="
                display:flex;
                justify-content:center;
                padding:20px;
             ">

            <svg id="gameCylinder"
                 viewBox="0 0 320 340"
                 style="
                    width:280px;
                    max-width:90%;
                    overflow:visible;
                 ">

                <defs>

                    <linearGradient id="rubyBody">

                        <stop offset="0%"
                              stop-color="#49091E"/>

                        <stop offset="25%"
                              stop-color="#B8274A"/>

                        <stop offset="50%"
                              stop-color="#E04C65"/>

                        <stop offset="75%"
                              stop-color="#A51D3D"/>

                        <stop offset="100%"
                              stop-color="#49091E"/>

                    </linearGradient>

                    <linearGradient id="metalGold"
                                    x1="0" y1="0"
                                    x2="1" y2="1">

                        <stop offset="0%"
                              stop-color="#FFF8C6"/>

                        <stop offset="35%"
                              stop-color="#FFD447"/>

                        <stop offset="65%"
                              stop-color="#A96A07"/>

                        <stop offset="100%"
                              stop-color="#FFF3B0"/>

                    </linearGradient>

                    <linearGradient id="aquaStick">

                        <stop offset="0%"
                              stop-color="#2FA99E"/>

                        <stop offset="50%"
                              stop-color="#A8FFF3"/>

                        <stop offset="100%"
                              stop-color="#7FE7DC"/>

                    </linearGradient>

                </defs>

                <ellipse cx="160" cy="315"
                         rx="100" ry="15"
                         fill="#000000"
                         opacity=".3"/>

                <ellipse cx="160" cy="115"
                         rx="93" ry="25"
                         fill="#290A24"
                         stroke="url(#metalGold)"
                         stroke-width="7"/>

                <g id="fortuneSticks">

                    <rect x="100" y="28"
                          width="15" height="140"
                          rx="5"
                          fill="url(#aquaStick)"
                          transform="rotate(-15 107 120)"/>

                    <rect x="125" y="8"
                          width="15" height="160"
                          rx="5"
                          fill="url(#aquaStick)"
                          transform="rotate(-7 132 120)"/>

                    <rect x="151" y="17"
                          width="15" height="150"
                          rx="5"
                          fill="url(#aquaStick)"/>

                    <rect x="177" y="3"
                          width="15" height="170"
                          rx="5"
                          fill="url(#aquaStick)"
                          transform="rotate(7 184 120)"/>

                    <rect x="203" y="32"
                          width="15" height="140"
                          rx="5"
                          fill="url(#aquaStick)"
                          transform="rotate(15 210 120)"/>

                </g>

                <path d="
                    M67 115
                    Q160 145 253 115
                    L243 280
                    Q160 325 77 280
                    Z
                "
                fill="url(#rubyBody)"
                stroke="url(#metalGold)"
                stroke-width="5"/>

                <path d="M70 140 Q160 170 250 140"
                      fill="none"
                      stroke="url(#metalGold)"
                      stroke-width="5"/>

                <path d="M76 268 Q160 305 244 268"
                      fill="none"
                      stroke="url(#metalGold)"
                      stroke-width="6"/>

                <circle cx="160" cy="213"
                        r="52"
                        fill="#68142D"
                        stroke="url(#metalGold)"
                        stroke-width="4"/>

                <circle cx="160" cy="213"
                        r="44"
                        fill="none"
                        stroke="#FFD447"
                        stroke-width="1"/>

                <!-- Royal ladybug -->

                <path d="
                    M138 180
                    L144 158
                    L160 173
                    L176 158
                    L182 180 Z
                "
                fill="url(#metalGold)"/>

                <ellipse cx="160" cy="220"
                         rx="29" ry="34"
                         fill="url(#metalGold)"/>

                <path d="M160 187 V254"
                      stroke="#68142D"
                      stroke-width="3"/>

                <circle cx="145" cy="208"
                        r="6" fill="#68142D"/>

                <circle cx="175" cy="208"
                        r="6" fill="#68142D"/>

                <circle cx="146" cy="230"
                        r="5" fill="#68142D"/>

                <circle cx="174" cy="230"
                        r="5" fill="#68142D"/>

                <text x="160" y="290"
                      text-anchor="middle"
                      fill="#FFF3B0"
                      font-size="14"
                      font-family="Cinzel">

                    ROYAL FORTUNE

                </text>

            </svg>

        </div>

        <button id="drawFortuneButton"
                class="royal-button">

            ✦ เขย่าเซียมซี ✦

        </button>

        <!-- SECOND CHANCE -->

        <div id="choiceScreen"
             class="royal-card hidden"
             style="margin-top:25px">

            <h2 class="fortune-title">
                ท่านพร้อมรับคำทำนายนี้หรือไม่?
            </h2>

            <p id="chanceCounter"
               class="fortune-description">
            </p>

            <div class="button-group">

                <button id="acceptFortuneButton"
                        class="royal-button">

                    พร้อมรับคำทำนาย

                </button>

                <button id="rerollFortuneButton"
                        class="secondary-button">

                    อาจจะยัง · Second Chance

                </button>

            </div>

        </div>

        <!-- FORTUNE -->

        <div id="gameFortuneCard"
             class="fortune-card hidden"
             style="margin:30px auto">

            <div style="
                color:#FFE5A3;
                font-family:Cinzel;
                letter-spacing:3px;
            ">

                ✦ YOUR ROYAL FORTUNE ✦

            </div>

            <h2 id="gameFortuneTitle"
                class="fortune-title">
            </h2>

            <div class="gold-divider"></div>

            <p id="gameFortuneDescription"
               class="fortune-description"
               style="
                   color:#FFF9F0;
                   line-height:1.9;
                   white-space:pre-wrap;
               ">
            </p>

            <button id="revealGiftButton"
                    class="royal-button">

                เปิดหมายเลขของขวัญ

            </button>

        </div>

        <!-- COUNTDOWN -->

        <div id="gameCountdownScreen"
             class="hidden">

            <h2 class="royal-title">
                โชคชะตากำลังเปิดเผย...
            </h2>

            <div id="gameCountdown"
                 class="lucky-number"
                 style="font-size:150px">

                3

            </div>

        </div>

        <!-- GIFT RESULT -->

        <div id="gameGiftScreen"
             class="fortune-card hidden">

            <div style="
                color:#FFE5A3;
                font-family:Cinzel;
                letter-spacing:3px;
            ">

                ✦ YOUR ROYAL GIFT ✦

            </div>

            <h2 class="fortune-title">
                ท่านได้รับของขวัญหมายเลข
            </h2>

            <div id="gameGiftNumber"
                 class="lucky-number"
                 style="font-size:130px">
            </div>

            <p id="gameGiftMessage"
               class="fortune-description">
            </p>

            <div class="gold-divider"></div>

            <p id="gameNextPlayer"
               class="fortune-description">
            </p>

            <button id="nextPlayerButton"
                    class="royal-button">

                เชิญผู้เล่นท่านถัดไป

            </button>

        </div>

        <!-- COMPLETED GAME -->

        <div id="gameCompletedScreen"
             class="hidden">

            <h1 class="royal-title">

                พิธีมหามงคลสำเร็จ!

            </h1>

            <p class="fortune-description">

                ขอให้ทุกท่านมั่งคั่ง
                รุ่งเรือง
                และสมหวังตลอดปี 2027

            </p>

            <div id="gameHistory"
                 style="margin:30px auto">
            </div>

            <button id="restartGameButton"
                    class="royal-button">

                กลับสู่หน้าแรก

            </button>

        </div>

        <!-- PROGRESS -->

        <div style="margin-top:30px">

            <p id="gameProgressText"
               style="color:#FFE5A3">
            </p>

            <div class="progress-bar">

                <div id="gameProgressFill"
                     class="progress-fill">
                </div>

            </div>

        </div>

        <p id="gameOnlineError"
           role="status"
           style="
                color:#FFB0B0;
                overflow-wrap:anywhere;
                margin-top:15px;
           ">
        </p>

    `;

    $("readyScreen").after(section);

    bindGameEvents();

}

/* ==========================================
   GAME SCREEN CONTROLLER
========================================== */

function showGameScreen() {

    [
        "setupScreen",
        "lobbyScreen",
        "readyScreen",
        "ceremonyScreen",
        "adminLoginScreen"
    ].forEach(id => {

        $(id)?.classList.add("hidden");

    });

    $("fortuneGameScreen")
        .classList.remove("hidden");

}

function visible(id, show) {

    $(id)?.classList.toggle(
        "hidden",
        !show
    );

}

/* ==========================================
   BUTTON CONTROLLER
========================================== */

function setButtonsDisabled(disabled) {

    [
        "drawFortuneButton",
        "acceptFortuneButton",
        "rerollFortuneButton",
        "revealGiftButton",
        "nextPlayerButton"
    ].forEach(id => {

        if ($(id)) {

            $(id).disabled = disabled;

        }

    });

}

function showError(error) {

    console.error(error);

    $("gameOnlineError").textContent =

        error.message ||

        "เกิดข้อผิดพลาดในการเชื่อมต่อ";

}

async function safeAction(action) {

    if (busy) return;

    busy = true;

    setButtonsDisabled(true);

    $("gameOnlineError").textContent = "";

    try {

        if (!isAdminUser(auth.currentUser)) {

            throw new Error(
                "ไม่มีสิทธิ์ควบคุมเกม"
            );

        }

        await action();

    } catch (error) {

        showError(error);

    } finally {

        busy = false;

        if (game) renderGame();

    }

}

/* ==========================================
   INITIALIZE ONLINE GAME STATE
========================================== */

async function openOnlineGame() {

    const roomId =
        localStorage.getItem(ROOM_KEY);

    if (!roomId) {

        throw new Error("ไม่พบห้องเกมออนไลน์");

    }

    roomRef = doc(
        db,
        "games",
        roomId
    );

    stateRef = doc(
        roomRef,
        "private",
        "gameState"
    );

    const roomSnapshot = await getDoc(roomRef);

    if (!roomSnapshot.exists()) {

        throw new Error("ไม่พบห้องเกม");

    }

    const existingState = await getDoc(stateRef);

    if (!existingState.exists()) {

        const playersSnapshot = await getDocs(
            collection(roomRef, "players")
        );

        const players = playersSnapshot.docs.map(

            item => ({

                uid: item.id,

                number: item.data().playerNumber

            })

        );

        const total =
            roomSnapshot.data().totalPlayers;

        if (players.length !== total) {

            throw new Error(
                "จำนวนผู้เล่นยังไม่ครบ"
            );

        }

        const numbers = players.map(
            item => item.number
        );

        if (

            new Set(numbers).size !== total ||

            numbers.some(number =>

                !Number.isInteger(number) ||

                number < 1 ||

                number > total

            )

        ) {

            throw new Error(
                "หมายเลขผู้เล่นไม่ถูกต้อง"
            );

        }

        const fortunes = getAllFortunes();

        const uniqueFortunes = new Set(
            fortunes.map(item => item.id)
        );

        if (

            uniqueFortunes.size <
            total + 1 ||

            uniqueFortunes.size !==
            fortunes.length

        ) {

            throw new Error(
                "จำนวนคำทำนายไม่เพียงพอหรือมี ID ซ้ำ"
            );

        }

        await runTransaction(

            db,

            async transaction => {

                const currentRoom =
                    await transaction.get(roomRef);

                const currentState =
                    await transaction.get(stateRef);

                if (currentState.exists()) return;

                if (

                    currentRoom.data().status !==
                    "ready" ||

                    currentRoom.data().joinedPlayers !==
                    total

                ) {

                    throw new Error(
                        "ห้องเกมยังไม่พร้อม"
                    );

                }

                const initialState = {

                    totalPlayers: total,

                    players,

                    numbers,

                    firstPlayer: null,

                    currentPlayer: null,

                    remainingNumbers: numbers,

                    completedPlayers: [],

                    usedFortuneIds: [],

                    secondChanceUsed: [],

                    pendingDraw: null,

                    history: [],

                    round: 0,

                    phase: "firstDraw",

                    revision: 0

                };

                transaction.set(

                    stateRef,

                    initialState

                );

                transaction.update(

                    roomRef,

                    {

                        status: "playing",

                        phase: "firstDraw",

                        currentPlayer: null,

                        round: 0

                    }

                );

            }

        );

    }

    showGameScreen();

    listenToGame();

}

/* ==========================================
   GAME REAL-TIME LISTENER
========================================== */

function listenToGame() {

    if (unsubscribe) unsubscribe();

    unsubscribe = onSnapshot(

        stateRef,

        snapshot => {

            if (!snapshot.exists()) return;

            game = snapshot.data();

            showGameScreen();

            if (!busy) {

                renderGame();

            }

        },

        showError

    );

}

/* ==========================================
   ATOMIC GAME UPDATE
========================================== */

async function changeGame(
    expectedPhase,
    mutate
) {

    if (!game) {

        throw new Error(
            "กำลังโหลดข้อมูลเกม"
        );

    }

    const expectedRevision = game.revision;

    await runTransaction(

        db,

        async transaction => {

            const snapshot =
                await transaction.get(stateRef);

            if (!snapshot.exists()) {

                throw new Error(
                    "ไม่พบข้อมูลเกม"
                );

            }

            const state = snapshot.data();

            if (

                state.phase !== expectedPhase ||

                state.revision !== expectedRevision

            ) {

                throw new Error(
                    "สถานะเกมเปลี่ยนแล้ว กรุณาลองใหม่"
                );

            }

            mutate(state, transaction);

            state.revision += 1;

            transaction.set(
                stateRef,
                state
            );

            transaction.update(

                roomRef,

                {

                    status:

                        state.phase === "completed"

                        ? "completed"

                        : "playing",

                    phase: state.phase,

                    currentPlayer:
                        state.currentPlayer,

                    round: state.round,

                    completedCount:
                        state.completedPlayers.length

                }

            );

        }

    );

}

/* ==========================================
   SHAKE ANIMATION
========================================== */

async function shakeCylinder() {

    const cylinder = $("gameCylinder");

    const animation = cylinder.animate(

        [

            { transform: "rotate(0deg)" },

            { transform: "rotate(-12deg)" },

            { transform: "rotate(12deg)" },

            { transform: "rotate(-9deg)" },

            { transform: "rotate(9deg)" },

            { transform: "rotate(0deg)" }

        ],

        {

            duration: 550,

            iterations: 3,

            easing: "ease-in-out"

        }

    );

    try {

        await animation.finished;

    } catch {

        // Animation cancellation does not
        // modify game data.

    }

}

/* ==========================================
   SELECT FIRST PLAYER
========================================== */

async function selectFirstPlayer() {

    await shakeCylinder();

    await changeGame(

        "firstDraw",

        state => {

            const first = randomItem(
                state.numbers
            );

            state.firstPlayer = first;

            state.currentPlayer = first;

            state.round = 1;

            state.phase = "ready";

        }

    );

}

/* ==========================================
   AVAILABLE GIFT NUMBERS

   Reserve first player's gift until last
   to guarantee one complete cycle.
========================================== */

function getEligibleGiftNumbers(state) {

    const isLastRound =

        state.completedPlayers.length ===

        state.totalPlayers - 1;

    return state.remainingNumbers.filter(

        number => {

            if (

                number === state.currentPlayer

            ) return false;

            if (isLastRound) {

                return number ===
                    state.firstPlayer;

            }

            if (

                number === state.firstPlayer ||

                state.completedPlayers.includes(
                    number
                )

            ) return false;

            return true;

        }

    );

}

/* ==========================================
   CREATE PENDING DRAW
========================================== */

function createPendingDraw(
    state,
    previous = null
) {

    const excludedFortuneIds = [

        ...state.usedFortuneIds

    ];

    if (previous) {

        excludedFortuneIds.push(
            previous.fortune.id
        );

    }

    const availableFortunes =
        getAllFortunes().filter(

            item =>
                !excludedFortuneIds.includes(
                    item.id
                )

        );

    if (!availableFortunes.length) {

        throw new Error(
            "ไม่มีคำทำนายเหลือในระบบ"
        );

    }

    let eligibleNumbers =
        getEligibleGiftNumbers(state);

    if (!eligibleNumbers.length) {

        throw new Error(
            "ไม่มีหมายเลขของขวัญที่สามารถเลือกได้"
        );

    }

    if (

        previous &&

        eligibleNumbers.length > 1

    ) {

        eligibleNumbers =
            eligibleNumbers.filter(

                number =>
                    number !==
                    previous.giftNumber

            );

    }

    const fortune =
        randomItem(availableFortunes);

    return {

        fortune: {

            id: fortune.id,

            title: fortune.title,

            description: fortune.description

        },

        giftNumber: randomItem(
            eligibleNumbers
        )

    };

}

/* ==========================================
   DRAW FORTUNE
========================================== */

async function drawFortune() {

    // Publish drawing status to mobile.

    await changeGame(

        "ready",

        state => {

            state.phase = "drawing";

        }

    );

    await shakeCylinder();

    // Obtain the latest committed revision.

    game = (await getDoc(stateRef)).data();

    await finishDrawing();

}

async function finishDrawing() {

    await changeGame(

        "drawing",

        state => {

            state.pendingDraw =
                createPendingDraw(state);

            state.phase = "choice";

        }

    );

}

/* ==========================================
   ACCEPT FORTUNE
========================================== */

async function acceptFortune() {

    await changeGame(

        "choice",

        state => {

            if (!state.pendingDraw) {

                throw new Error(
                    "ไม่พบคำทำนาย"
                );

            }

            state.phase = "fortune";

        }

    );

}

/* ==========================================
   SECOND CHANCE
========================================== */

async function rerollFortune() {

    await changeGame(

        "choice",

        state => {

            if (

                state.secondChanceUsed.includes(
                    state.currentPlayer
                )

            ) {

                throw new Error(
                    "ท่านใช้ Second Chance ไปแล้ว"
                );

            }

            const previous =
                state.pendingDraw;

            if (!previous) {

                throw new Error(
                    "ไม่พบคำทำนายเดิม"
                );

            }

            state.pendingDraw =
                createPendingDraw(

                    state,

                    previous

                );

            state.secondChanceUsed.push(
                state.currentPlayer
            );

            // Automatically accept replacement.

            state.phase = "fortune";

        }

    );

}

/* ==========================================
   GIFT COUNTDOWN
========================================== */

async function revealGift() {

    await changeGame(

        "fortune",

        state => {

            state.phase = "countdown";

        }

    );

    game = (await getDoc(stateRef)).data();

    await finishCountdown();

}

async function finishCountdown() {

    visible("gameFortuneCard", false);

    visible("gameCountdownScreen", true);

    for (let count = 3; count >= 1; count--) {

        $("gameCountdown").textContent =
            count;

        $("gameCountdown").animate(

            [

                { transform: "scale(.6)",
                  opacity: ".3" },

                { transform: "scale(1.15)",
                  opacity: "1" },

                { transform: "scale(1)",
                  opacity: "1" }

            ],

            { duration: 600 }

        );

        await delay(1000);

    }

    await commitGiftResult();

}

/* ==========================================
   COMMIT PERSONAL RESULT

   All writes succeed together:
   - private game state
   - public room state
   - personal result
   - player status
   - admin history
========================================== */

async function commitGiftResult() {

    await changeGame(

        "countdown",

        (state, transaction) => {

            const pending =
                state.pendingDraw;

            if (!pending) {

                throw new Error(
                    "ไม่พบผลการเสี่ยงเซียมซี"
                );

            }

            const player = state.players.find(

                item =>

                    item.number ===
                    state.currentPlayer

            );

            if (!player) {

                throw new Error(
                    "ไม่พบข้อมูลผู้เล่น"
                );

            }

            if (

                state.completedPlayers.includes(
                    state.currentPlayer
                ) ||

                state.usedFortuneIds.includes(
                    pending.fortune.id
                ) ||

                !getEligibleGiftNumbers(state)
                    .includes(pending.giftNumber)

            ) {

                throw new Error(
                    "ผลการจับฉลากไม่ถูกต้อง"
                );

            }

            const result = {

                round: state.round,

                playerNumber:
                    state.currentPlayer,

                giftNumber:
                    pending.giftNumber,

                fortune:
                    pending.fortune,

                secondChanceUsed:

                    state.secondChanceUsed.includes(
                        state.currentPlayer
                    )

            };

            state.completedPlayers.push(
                state.currentPlayer
            );

            state.usedFortuneIds.push(
                pending.fortune.id
            );

            state.remainingNumbers =

                state.remainingNumbers.filter(

                    number =>

                        number !==
                        pending.giftNumber

                );

            state.history.push(result);

            state.phase = "revealed";

            const playerRef = doc(

                roomRef,

                "players",

                player.uid

            );

            const resultRef = doc(

                roomRef,

                "results",

                player.uid

            );

            const historyRef = doc(

                roomRef,

                "history",

                String(state.round)

            );

            transaction.set(

                resultRef,

                {

                    ...result,

                    revealedAt:
                        serverTimestamp()

                }

            );

            transaction.update(

                playerRef,

                {

                    status: "completed",

                    hasPlayed: true,

                    secondChanceUsed:
                        result.secondChanceUsed

                }

            );

            transaction.set(

                historyRef,

                {

                    ...result,

                    revealedAt:
                        serverTimestamp()

                }

            );

        }

    );

}

/* ==========================================
   NEXT PLAYER
========================================== */

async function nextPlayer() {

    await changeGame(

        "revealed",

        state => {

            if (

                state.completedPlayers.length ===
                state.totalPlayers

            ) {

                state.phase = "completed";

                state.currentPlayer = null;

                state.pendingDraw = null;

                return;

            }

            state.currentPlayer =
                state.pendingDraw.giftNumber;

            state.pendingDraw = null;

            state.round += 1;

            state.phase = "ready";

        }

    );

}

/* ==========================================
   RENDER GAME
========================================== */

function renderGame() {

    if (!game) return;

    const phase = game.phase;

    const completed =
        game.completedPlayers.length;

    $("gameRoundLabel").textContent =

        phase === "firstDraw"

        ? "THE FIRST DESTINY"

        : `ROYAL FORTUNE · ROUND ${game.round}`;

    $("gameProgressText").textContent =

        `เสร็จสิ้น ${completed} / ${game.totalPlayers} ท่าน`;

    $("gameProgressFill").style.width =

        `${completed / game.totalPlayers * 100}%`;

    $("gamePlayerNumber").textContent =

        game.currentPlayer === null

        ? ""

        : formatNumber(game.currentPlayer);

    [

        "gameCylinderStage",

        "drawFortuneButton",

        "choiceScreen",

        "gameFortuneCard",

        "gameCountdownScreen",

        "gameGiftScreen",

        "gameCompletedScreen"

    ].forEach(id => visible(id, false));

    visible("gamePlayerNumber", false);

    $("gameHeading").textContent = "";

    $("gameMessage").textContent = "";

    setButtonsDisabled(busy);

    switch (phase) {

        /* FIRST PLAYER */

        case "firstDraw":

            $("gameHeading").textContent =
                "ผู้ใดจะได้รับเลือกเป็นคนแรก";

            $("gameMessage").textContent =
                "เขย่าเซียมซีเพื่อเลือกผู้เปิดพิธี";

            $("drawFortuneButton").textContent =
                "✦ เลือกผู้เล่นคนแรก ✦";

            visible("gameCylinderStage", true);

            visible("drawFortuneButton", true);

            break;

        /* PLAYER TURN */

        case "ready":

            $("gameHeading").textContent =
                "ถึงเวลาของท่านแล้ว";

            $("gameMessage").textContent =
                "ขอเชิญเจ้าของหมายเลขนี้มาเสี่ยงเซียมซี";

            $("drawFortuneButton").textContent =
                "✦ เขย่าเซียมซี ✦";

            visible("gamePlayerNumber", true);

            visible("gameCylinderStage", true);

            visible("drawFortuneButton", true);

            break;

        /* RECOVER INTERRUPTED DRAW */

        case "drawing":

            $("gameHeading").textContent =
                "โชคชะตากำลังเปิดเผย";

            visible("gameCylinderStage", true);

            visible("gamePlayerNumber", true);

            $("drawFortuneButton").textContent =
                "ดำเนินการเสี่ยงเซียมซีต่อ";

            visible("drawFortuneButton", true);

            break;

        /* SECOND CHANCE */

        case "choice":

            $("gameHeading").textContent =
                "คำทำนายกำลังรอท่าน";

            visible("gamePlayerNumber", true);

            visible("choiceScreen", true);

            const used =

                game.secondChanceUsed.includes(
                    game.currentPlayer
                );

            $("chanceCounter").textContent =

                used

                ? "Second Chance คงเหลือ 0 ครั้ง"

                : "Second Chance คงเหลือ 1 ครั้ง";

            $("rerollFortuneButton").disabled =
                used || busy;

            break;

        /* SHOW FORTUNE */

        case "fortune":

            $("gameHeading").textContent =
                "คำทำนายมหามงคล";

            visible("gamePlayerNumber", true);

            $("gameFortuneTitle").textContent =
                game.pendingDraw.fortune.title;

            $("gameFortuneDescription").textContent =
                game.pendingDraw.fortune.description;

            $("revealGiftButton").textContent =
                "เปิดหมายเลขของขวัญ";

            visible("gameFortuneCard", true);

            break;

        /* RECOVER INTERRUPTED COUNTDOWN */

        case "countdown":

            $("gameHeading").textContent =
                "พร้อมเปิดหมายเลขของขวัญ";

            $("gameFortuneTitle").textContent =
                game.pendingDraw.fortune.title;

            $("gameFortuneDescription").textContent =
                game.pendingDraw.fortune.description;

            $("revealGiftButton").textContent =
                "ดำเนินการเปิดของขวัญต่อ";

            visible("gameFortuneCard", true);

            break;

        /* GIFT RESULT */

        case "revealed":

            $("gameHeading").textContent =
                "โชคลาภเป็นของท่าน";

            $("gameGiftNumber").textContent =
                formatNumber(
                    game.pendingDraw.giftNumber
                );

            $("gameGiftMessage").textContent =
                "ส่งใบคำทำนายไปยังมือถือของท่านแล้ว";

            const isLast =

                completed === game.totalPlayers;

            $("gameNextPlayer").textContent =

                isLast

                ? "ผู้เล่นทุกท่านได้รับของขวัญครบแล้ว"

                : "ผู้เล่นท่านถัดไปคือหมายเลข " +

                    formatNumber(
                        game.pendingDraw.giftNumber
                    );

            $("nextPlayerButton").textContent =

                isLast

                ? "✦ ปิดพิธีมหามงคล ✦"

                : "เชิญผู้เล่นท่านถัดไป";

            visible("gameGiftScreen", true);

            break;

        /* COMPLETED */

        case "completed":

            visible("gameCompletedScreen", true);

            renderHistory();

            if (

                !$("gameCompletedScreen")
                    .dataset.celebrated

            ) {

                $("gameCompletedScreen")
                    .dataset.celebrated = "true";

                launchConfetti();

            }

            break;

    }

}

/* ==========================================
   FINAL HISTORY
========================================== */

function renderHistory() {

    const container = $("gameHistory");

    container.replaceChildren();

    game.history.forEach(result => {

        const row =
            document.createElement("div");

        row.style.cssText = `
            padding:18px;
            margin:12px 0;
            border:1px solid #D6A32955;
            border-radius:14px;
            background:#190B2555;
            text-align:left;
            color:#FFF9F0;
        `;

        const heading =
            document.createElement("h3");

        heading.style.color = "#FFE5A3";

        heading.textContent =

            `หมายเลข ${formatNumber(result.playerNumber)}` +

            ` → ของขวัญ ${formatNumber(result.giftNumber)}`;

        const fortuneTitle =
            document.createElement("p");

        fortuneTitle.textContent =
            result.fortune.title;

        const chance =
            document.createElement("small");

        chance.textContent =

            result.secondChanceUsed

            ? "ใช้ Second Chance"

            : "รับคำทำนายครั้งแรก";

        row.append(

            heading,

            fortuneTitle,

            chance

        );

        container.appendChild(row);

    });

}

/* ==========================================
   GOLD CONFETTI
========================================== */

function launchConfetti() {

    if (

        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches

    ) return;

    const colors = [

        "#FFD447",

        "#FFF3B0",

        "#A51D3D",

        "#7FE7DC"

    ];

    for (let i = 0; i < 100; i++) {

        const particle =
            document.createElement("div");

        particle.style.cssText = `

            position:fixed;

            top:-20px;

            left:${Math.random() * 100}vw;

            width:${5 + Math.random() * 8}px;

            height:12px;

            background:${randomItem(colors)};

            z-index:9999;

            pointer-events:none;

        `;

        document.body.appendChild(particle);

        const animation = particle.animate(

            [

                {
                    transform:
                        "translateY(0) rotate(0deg)",

                    opacity: 1
                },

                {
                    transform:
                        "translateY(110vh) rotate(720deg)",

                    opacity: 0
                }

            ],

            {

                duration:
                    2500 + Math.random() * 2200,

                delay: Math.random() * 1200,

                fill: "forwards"

            }

        );

        animation.finished

            .catch(() => {})

            .finally(() => particle.remove());

    }

}

/* ==========================================
   BIND BUTTONS
========================================== */

function bindGameEvents() {

    $("drawFortuneButton").onclick = () =>

        safeAction(async () => {

            if (game.phase === "firstDraw") {

                await selectFirstPlayer();

            } else if (game.phase === "ready") {

                await drawFortune();

            } else if (game.phase === "drawing") {

                await finishDrawing();

            }

        });

    $("acceptFortuneButton").onclick = () =>

        safeAction(acceptFortune);

    $("rerollFortuneButton").onclick = () =>

        safeAction(rerollFortune);

    $("revealGiftButton").onclick = () =>

        safeAction(async () => {

            if (game.phase === "countdown") {

                await finishCountdown();

            } else {

                await revealGift();

            }

        });

    $("nextPlayerButton").onclick = () =>

        safeAction(nextPlayer);

    $("restartGameButton").onclick = () => {

        if (!confirm(
            "ต้องการกลับไปสร้างห้องใหม่หรือไม่?"
        )) return;

        localStorage.removeItem(ROOM_KEY);

        location.reload();

    };

}

/* ==========================================
   CONNECT TO ADMIN ONLINE
========================================== */

function connectReadyButton() {

    const original = $("firstDrawButton");

    if (!original) return;

    const replacement =
        original.cloneNode(true);

    original.replaceWith(replacement);

    replacement.textContent =
        "✦ เริ่มเสี่ยงเซียมซี ✦";

    replacement.onclick = () =>

        safeAction(openOnlineGame);

    // Admin Online V1.1 initially disables
    // this button. Enable when ready is visible.

    const observer = new MutationObserver(() => {

        const ready = !$("readyScreen")
            .classList.contains("hidden");

        if (

            ready &&

            isAdminUser(auth.currentUser)

        ) {

            replacement.disabled = false;

        }

    });

    observer.observe(

        $("readyScreen"),

        {

            attributes: true,

            attributeFilter: ["class"]

        }

    );

    observer.observe(

        replacement,

        {

            attributes: true,

            attributeFilter: ["disabled"]

        }

    );

    if (

        !$("readyScreen")
            .classList.contains("hidden") &&

        isAdminUser(auth.currentUser)

    ) {

        replacement.disabled = false;

    }

}

/* ==========================================
   RESUME GAME AFTER REFRESH
========================================== */

function createResumeButton() {

    if ($("resumeOnlineGameButton")) return;

    const button =
        document.createElement("button");

    button.id = "resumeOnlineGameButton";

    button.className = "secondary-button";

    button.style.marginTop = "20px";

    button.textContent =
        "กลับเข้าสู่เกมที่กำลังเล่น";

    button.onclick = () =>

        safeAction(async () => {

            const id =
                localStorage.getItem(ROOM_KEY);

            if (!id) {

                alert("ไม่พบห้องเกมเดิม");

                return;

            }

            const snapshot = await getDoc(

                doc(

                    db,

                    "games",

                    id,

                    "private",

                    "gameState"

                )

            );

            if (!snapshot.exists()) {

                alert(
                    "ห้องเดิมยังไม่ได้เริ่มเสี่ยงเซียมซี"
                );

                return;

            }

            await openOnlineGame();

        });

    $("setupScreen").appendChild(button);

}

/* ==========================================
   INITIALIZATION
========================================== */

async function initialize() {

    createGameScreen();

    await authReady;

    connectReadyButton();

    onAuthStateChanged(

        auth,

        user => {

            if (isAdminUser(user)) {

                createResumeButton();

            }

        }

    );

}

initialize().catch(console.error);

/* ==========================================
   END — ONLINE GAME ENGINE V1.0
========================================== */
import "./lucky-draw.js?v=1";
