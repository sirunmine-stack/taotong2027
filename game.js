
/* ==========================================
   TAOTONG ROYAL FORTUNE 2027
   GAME LOGIC V1.0
========================================== */

(() => {

    "use strict";

    const STORAGE_KEY = "taotong2027_game_v1";

    let game = null;
    let isAnimating = false;

    const $ = id => document.getElementById(id);

    const delay = ms =>
        new Promise(resolve => setTimeout(resolve, ms));

    const formatNumber = number =>
        String(number).padStart(2, "0");

    const randomItem = array => {

        if (!array.length) {
            throw new Error("ไม่มีข้อมูลสำหรับสุ่ม");
        }

        return array[
            Math.floor(Math.random() * array.length)
        ];

    };

    /* ==========================================
       GAME STATE
    ========================================== */

    function createGameState(total) {

        if (!validateFortuneCollection(total)) {
            throw new Error(
                "จำนวนคำทำนายไม่เพียงพอ"
            );
        }

        return {

            gameId: crypto.randomUUID(),

            totalPlayers: total,

            status: "firstDraw",

            firstPlayer: null,

            currentPlayer: null,

            remainingNumbers: Array.from(
                { length: total },
                (_, i) => i + 1
            ),

            usedFortuneIds: [],

            secondChanceUsed: [],

            completedPlayers: [],

            pendingDraw: null,

            history: [],

            round: 1,

            createdAt: new Date().toISOString()

        };

    }

    function saveGame() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(game)
            );

        } catch (error) {

            console.error("Save game failed", error);

            alert(
                "ไม่สามารถบันทึกเกมบนอุปกรณ์นี้ได้"
            );

        }

    }

    function loadGame() {

        try {

            const stored =
                localStorage.getItem(STORAGE_KEY);

            return stored
                ? JSON.parse(stored)
                : null;

        } catch (error) {

            return null;

        }

    }

    /* ==========================================
       CREATE GAME SCREEN
    ========================================== */

    function createGameScreen() {

        if ($("fortuneGameScreen")) return;

        const screen =
            document.createElement("section");

        screen.id = "fortuneGameScreen";

        screen.className =
            "royal-card hidden";

        screen.style.maxWidth = "850px";

        screen.style.margin = "30px auto";

        screen.innerHTML = `

            <div class="chapter-label">
                ✦ THE ROYAL ORACLE ✦
            </div>

            <div id="gameRoundLabel"
                 class="status-text">
            </div>

            <h2 id="gameHeading"
                class="fortune-title">
                พิธีเสี่ยงเซียมซี
            </h2>

            <p id="gameMessage"
               class="fortune-description">
            </p>

            <div id="gamePlayerNumber"
                 class="player-number hidden">
            </div>

            <!-- FORTUNE CYLINDER -->

            <div id="gameCylinderStage"
                 class="fortune-stage">

                <div class="magic-circle"></div>

                <svg id="gameCylinder"
                     viewBox="0 0 300 320"
                     width="280"
                     style="max-width:100%;
                            transform-origin:center bottom">

                    <defs>

                        <linearGradient id="cylinderGold"
                            x1="0" y1="0"
                            x2="1" y2="1">

                            <stop offset="0%"
                                  stop-color="#FFFCE6"/>

                            <stop offset="25%"
                                  stop-color="#FFD447"/>

                            <stop offset="55%"
                                  stop-color="#A76208"/>

                            <stop offset="80%"
                                  stop-color="#FFE478"/>

                            <stop offset="100%"
                                  stop-color="#D69A12"/>

                        </linearGradient>

                        <linearGradient id="cylinderRuby">

                            <stop offset="0%"
                                  stop-color="#65071F"/>

                            <stop offset="30%"
                                  stop-color="#D82A4B"/>

                            <stop offset="45%"
                                  stop-color="#FF8991"/>

                            <stop offset="75%"
                                  stop-color="#A51034"/>

                            <stop offset="100%"
                                  stop-color="#65071F"/>

                        </linearGradient>

                        <linearGradient id="stickAqua">

                            <stop offset="0%"
                                  stop-color="#299B9B"/>

                            <stop offset="40%"
                                  stop-color="#B8FFF2"/>

                            <stop offset="70%"
                                  stop-color="#7FE7DC"/>

                            <stop offset="100%"
                                  stop-color="#298F96"/>

                        </linearGradient>

                    </defs>

                    <g id="fortuneSticks"></g>

                    <path
                        d="M80 130
                           L93 281
                           Q150 315 207 281
                           L220 130 Z"

                        fill="url(#cylinderRuby)"

                        stroke="url(#cylinderGold)"

                        stroke-width="5"/>

                    <ellipse
                        cx="150"
                        cy="130"
                        rx="70"
                        ry="15"

                        fill="#73172C"

                        stroke="url(#cylinderGold)"

                        stroke-width="6"/>

                    <path
                        d="M87 160 Q150 178 213 160
                           M93 263 Q150 284 207 263"

                        stroke="url(#cylinderGold)"

                        stroke-width="7"

                        fill="none"/>

                    <circle
                        cx="150"
                        cy="220"
                        r="38"

                        fill="#861C38"

                        stroke="url(#cylinderGold)"

                        stroke-width="3"/>

                    <text
                        x="150"
                        y="237"
                        text-anchor="middle"
                        font-size="52"
                        font-weight="bold"
                        fill="url(#cylinderGold)">

                        福

                    </text>

                </svg>

            </div>

            <!-- MAIN ACTION -->

            <button id="drawFortuneButton"
                    class="royal-button full-width">

                ✦ เสี่ยงเซียมซี ✦

            </button>

            <!-- SECOND CHANCE -->

            <div id="choiceScreen"
                 class="second-chance hidden">

                <div class="chapter-label">
                    A CHOICE OF DESTINY
                </div>

                <div class="gold-text"
                     style="font-size:70px">
                    ✦
                </div>

                <h2 class="second-chance-title">
                    ท่านพร้อมรับคำทำนายนี้หรือไม่?
                </h2>

                <p class="fortune-description">

                    โชคชะตาอยู่ในมือของท่าน

                </p>

                <div class="button-group">

                    <button id="acceptFortuneButton"
                            class="royal-button">

                        รับคำทำนาย

                    </button>

                    <button id="rerollFortuneButton"
                            class="secondary-button">

                        อาจจะยัง

                    </button>

                </div>

                <hr class="gold-divider">

                <div class="fortune-label">

                    SECOND CHANCE

                </div>

                <div id="chanceCounter"
                     class="second-chance-count">

                    1 / 1

                </div>

            </div>

            <!-- FORTUNE RESULT -->

            <div id="gameFortuneCard"
                 class="fortune-card hidden">

                <div class="chapter-label">
                    THE ROYAL BLESSING
                </div>

                <h2 id="gameFortuneTitle"
                    class="fortune-title">
                </h2>

                <div class="fortune-stars">
                    ✦ ✦ ✦ ✦ ✦
                </div>

                <hr class="gold-divider">

                <p id="gameFortuneDescription"
                   class="fortune-description">
                </p>

                <hr class="gold-divider">

                <button id="revealGiftButton"
                        class="royal-button full-width">

                    ✦ เปิดเผยเลขนำโชค ✦

                </button>

            </div>

            <!-- COUNTDOWN -->

            <div id="gameCountdownScreen"
                 class="hidden">

                <div class="chapter-label">
                    ROYAL REWARD INCOMING
                </div>

                <div id="gameCountdown"
                     class="countdown-number">
                    3
                </div>

            </div>

            <!-- GIFT REVEAL -->

            <div id="gameGiftScreen"
                 class="reveal-card hidden">

                <div class="chapter-label">
                    YOUR ROYAL REWARD
                </div>

                <p id="gameGiftMessage"
                   class="fortune-description">
                </p>

                <div id="gameGiftNumber"
                     class="lucky-number">
                </div>

                <div id="gameNextPlayer"
                     class="next-player">
                </div>

                <div class="button-group">

                    <button id="nextPlayerButton"
                            class="royal-button">

                        ✦ ผู้เล่นคนถัดไป ✦

                    </button>

                </div>

            </div>

            <!-- GAME COMPLETED -->

            <div id="gameCompletedScreen"
                 class="hidden">

                <div class="gold-text"
                     style="font-size:90px">
                    ♛
                </div>

                <div class="chapter-label">
                    THE ROYAL CELEBRATION
                </div>

                <h2 class="fortune-title">

                    พิธีมหามงคลสำเร็จแล้ว!

                </h2>

                <p class="fortune-description">

                    เหล่าเต่าทองทุกท่านได้รับของขวัญ<br>

                    และพรแห่งโชคชะตาครบถ้วนแล้ว<br>

                    ขอให้ปี ๒๕๗๐ เป็นปีที่ดีของทุกคน

                </p>

                <div class="gold-text"
                     style="font-size:42px">

                    HAPPY NEW YEAR 2027

                </div>

                <hr class="gold-divider">

                <div id="gameHistory"></div>

                <div class="button-group">

                    <button id="restartGameButton"
                            class="secondary-button">

                        สร้างเกมใหม่

                    </button>

                </div>

            </div>

            <!-- GAME PROGRESS -->

            <hr class="gold-divider">

            <p id="gameProgressText"
               class="status-text">
            </p>

            <div class="progress-bar">

                <div id="gameProgressFill"
                     class="progress-fill">
                </div>

            </div>

        `;

        $("readyScreen").after(screen);

        bindGameEvents();

    }

    /* ==========================================
       RENDER FORTUNE STICKS
    ========================================== */

    function renderSticks() {

        const count = Math.max(
            1,
            Math.min(
                12,
                game.remainingNumbers.length
            )
        );

        let markup = "";

        for (let i = 0; i < count; i++) {

            const angle = count === 1
                ? 0
                : -27 + i * (54 / (count - 1));

            markup += `

                <g transform="rotate(
                    ${angle} 150 190
                )">

                    <rect
                        x="${142 + (i % 3) * 3}"
                        y="${15 + (i % 4) * 10}"
                        width="16"
                        height="175"
                        rx="4"

                        fill="url(#stickAqua)"

                        stroke="#B8FFF2"

                        stroke-width="1"/>

                    <rect
                        x="${142 + (i % 3) * 3}"
                        y="${20 + (i % 4) * 10}"
                        width="16"
                        height="7"

                        fill="url(#cylinderGold)"/>

                </g>

            `;

        }

        $("fortuneSticks").innerHTML = markup;

    }

    /* ==========================================
       SCREEN MANAGEMENT
    ========================================== */

    function hideGameElements() {

        [

            "gameCylinderStage",

            "drawFortuneButton",

            "choiceScreen",

            "gameFortuneCard",

            "gameCountdownScreen",

            "gameGiftScreen",

            "gameCompletedScreen",

            "gamePlayerNumber"

        ].forEach(id => {

            $(id).classList.add("hidden");

        });

    }

    function showElement(id) {

        $(id).classList.remove("hidden");

    }

    function updateProgress() {

        const completed =
            game.completedPlayers.length;

        $("gameProgressText").textContent =

            `ผู้เล่นที่ได้รับของขวัญแล้ว
             ${completed} / ${game.totalPlayers} คน`;

        $("gameProgressFill").style.width =

            `${completed /
                game.totalPlayers * 100}%`;

        $("gameRoundLabel").textContent =

            game.status === "firstDraw"
                ? "พิธีเลือกผู้เล่นคนแรก"
                : `ROUND ${
                    Math.min(
                        game.round,
                        game.totalPlayers
                    )
                } / ${game.totalPlayers}`;

    }

    /* ==========================================
       START GAME
    ========================================== */

    function startFortuneGame(total) {

        game = createGameState(total);

        saveGame();

        $("readyScreen").classList.add("hidden");

        $("setupScreen").classList.add("hidden");

        $("lobbyScreen").classList.add("hidden");

        showElement("fortuneGameScreen");

        renderGame();

        $("fortuneGameScreen").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }

    /* ==========================================
       SHAKE ANIMATION
    ========================================== */

    async function shakeCylinder() {

        showElement("gameCylinderStage");

        const cylinder = $("gameCylinder");

        cylinder.classList.add("shaking");

        await delay(1700);

        cylinder.classList.remove("shaking");

    }

    /* ==========================================
       SELECT FIRST PLAYER
    ========================================== */

    async function selectFirstPlayer() {

        if (
            isAnimating ||
            game.status !== "firstDraw"
        ) return;

        isAnimating = true;

        $("drawFortuneButton").disabled = true;

        try {

            await shakeCylinder();

            game.firstPlayer = randomItem(
                game.remainingNumbers
            );

            game.currentPlayer =
                game.firstPlayer;

            game.status = "ready";

            saveGame();

            renderGame();

            launchConfetti(45);

        } finally {

            isAnimating = false;

            $("drawFortuneButton").disabled = false;

        }

    }

    /* ==========================================
       VALID GIFT NUMBERS

       Reserve first player until final round.
       Prevent self-draw and duplicate gifts.
    ========================================== */

    function getEligibleNumbers() {

        const isLastRound =

            game.completedPlayers.length ===

            game.totalPlayers - 1;

        return game.remainingNumbers.filter(

            number => {

                if (
                    number === game.currentPlayer
                ) {

                    return false;

                }

                if (
                    !isLastRound &&
                    number === game.firstPlayer
                ) {

                    return false;

                }

                if (
                    !isLastRound &&
                    game.completedPlayers.includes(
                        number
                    )
                ) {

                    return false;

                }

                return true;

            }

        );

    }

    /* ==========================================
       CREATE PENDING DRAW
    ========================================== */

    function createPendingDraw(previous = null) {

        const fortune = drawRandomFortune(

            game.usedFortuneIds,

            previous
                ? [previous.fortune.id]
                : []

        );

        let eligible = getEligibleNumbers();

        if (
            previous &&
            eligible.length > 1
        ) {

            eligible = eligible.filter(

                number =>
                    number !== previous.giftNumber

            );

        }

        const giftNumber = randomItem(eligible);

        return {

            playerNumber: game.currentPlayer,

            giftNumber,

            fortune: { ...fortune }

        };

    }

    /* ==========================================
       FIRST FORTUNE DRAW
    ========================================== */

    async function drawFortune() {

        if (
            isAnimating ||
            game.status !== "ready"
        ) return;

        isAnimating = true;

        $("drawFortuneButton").disabled = true;

        try {

            await shakeCylinder();

            game.pendingDraw = createPendingDraw();

            game.status = "choice";

            saveGame();

            renderGame();

        } finally {

            isAnimating = false;

            $("drawFortuneButton").disabled = false;

        }

    }

    /* ==========================================
       ACCEPT FORTUNE
    ========================================== */

    function acceptFortune() {

        if (
            isAnimating ||
            game.status !== "choice" ||
            !game.pendingDraw
        ) return;

        game.status = "fortune";

        saveGame();

        renderGame();

    }

    /* ==========================================
       SECOND CHANCE

       Reroll and immediately show new fortune.
       Never ask for confirmation again.
    ========================================== */

    async function rerollFortune() {

        if (
            isAnimating ||
            game.status !== "choice" ||
            !game.pendingDraw
        ) return;

        if (

            game.secondChanceUsed.includes(
                game.currentPlayer
            )

        ) return;

        isAnimating = true;

        $("acceptFortuneButton").disabled = true;

        $("rerollFortuneButton").disabled = true;

        try {

            const previous =
                game.pendingDraw;

            const replacement =
                createPendingDraw(previous);

            $("choiceScreen")
                .classList.add("hidden");

            $("gameHeading").textContent =
                "โชคชะตากำลังเปลี่ยนแปลง";

            $("gameMessage").textContent =
                "พลังแห่งคำทำนายครั้งใหม่กำลังมา";

            await shakeCylinder();

            game.secondChanceUsed.push(
                game.currentPlayer
            );

            game.pendingDraw = replacement;

            game.status = "fortune";

            saveGame();

            renderGame();

            launchConfetti(30);

        } finally {

            isAnimating = false;

            $("acceptFortuneButton").disabled =
                false;

            $("rerollFortuneButton").disabled =
                false;

        }

    }

    /* ==========================================
       REVEAL GIFT NUMBER
    ========================================== */

    async function revealGift() {

        if (
            isAnimating ||
            game.status !== "fortune" ||
            !game.pendingDraw
        ) return;

        isAnimating = true;

        $("revealGiftButton").disabled = true;

        try {

            hideGameElements();

            $("gameHeading").textContent =
                "เปิดเผยโชคชะตา";

            $("gameMessage").textContent =
                "ของขวัญแห่งปีของท่านคือ...";

            showElement("gameCountdownScreen");

            for (let i = 3; i >= 1; i--) {

                $("gameCountdown").textContent = i;

                await delay(1000);

            }

            const result = {

                round: game.round,

                playerNumber:
                    game.currentPlayer,

                giftNumber:
                    game.pendingDraw.giftNumber,

                fortune: {
                    ...game.pendingDraw.fortune
                },

                secondChanceUsed:

                    game.secondChanceUsed.includes(
                        game.currentPlayer
                    ),

                revealedAt:
                    new Date().toISOString()

            };

            /* Validate before committing result */

            if (

                !getEligibleNumbers().includes(
                    result.giftNumber
                ) ||

                game.completedPlayers.includes(
                    result.playerNumber
                ) ||

                game.usedFortuneIds.includes(
                    result.fortune.id
                )

            ) {

                throw new Error(
                    "ผลการจับฉลากไม่ถูกต้อง"
                );

            }

            game.history.push(result);

            game.remainingNumbers =

                game.remainingNumbers.filter(

                    number =>
                        number !== result.giftNumber

                );

            game.usedFortuneIds.push(
                result.fortune.id
            );

            game.completedPlayers.push(
                result.playerNumber
            );

            game.pendingDraw = null;

            game.status = "revealed";

            saveGame();

            renderGame();

            launchConfetti(100);

        } finally {

            isAnimating = false;

            $("revealGiftButton").disabled = false;

        }

    }

    /* ==========================================
       NEXT PLAYER
    ========================================== */

    function nextPlayer() {

        if (
            isAnimating ||
            game.status !== "revealed"
        ) return;

        if (

            game.completedPlayers.length ===
            game.totalPlayers

        ) {

            completeGame();

            return;

        }

        const latestResult =

            game.history[
                game.history.length - 1
            ];

        game.currentPlayer =
            latestResult.giftNumber;

        game.round++;

        game.status = "ready";

        saveGame();

        renderGame();

    }

    /* ==========================================
       COMPLETE GAME
    ========================================== */

    function completeGame() {

        game.status = "completed";

        game.completedAt =
            new Date().toISOString();

        saveGame();

        /* Archive completed game */

        try {

            localStorage.setItem(

                `taotong2027_archive_${game.gameId}`,

                JSON.stringify(game)

            );

        } catch (error) {

            console.error(error);

        }

        renderGame();

        launchConfetti(180);

    }

    /* ==========================================
       RENDER GAME
    ========================================== */

    function renderGame() {

        hideGameElements();

        updateProgress();

        renderSticks();

        const title = $("gameHeading");

        const message = $("gameMessage");

        const drawButton = $("drawFortuneButton");

        switch (game.status) {

            case "firstDraw":

                title.textContent =
                    "เลือกผู้มีบุญคนแรก";

                message.textContent =

                    "ขอเชิญโชคชะตาเลือกผู้เริ่มพิธี";

                drawButton.textContent =

                    "✦ เสี่ยงเซียมซีเลือกคนแรก ✦";

                showElement("gameCylinderStage");

                showElement("drawFortuneButton");

                break;

            case "ready":

                title.textContent =
                    "ขอเชิญหมายเลข";


                // Use a single-line message.

                message.textContent =
                    "จงตั้งจิตอธิษฐาน แล้วเสี่ยงเซียมซี";

                $("gamePlayerNumber").textContent =

                    formatNumber(
                        game.currentPlayer
                    );

                drawButton.textContent =
                    "✦ เสี่ยงเซียมซี ✦";

                showElement("gamePlayerNumber");

                showElement("gameCylinderStage");

                showElement("drawFortuneButton");

                break;

            case "choice":

                title.textContent =
                    "โชคชะตาได้เลือกแล้ว";

                message.textContent =

                    "คำทำนายกำลังรอการตัดสินใจ";

                $("chanceCounter").textContent =

                    game.secondChanceUsed.includes(
                        game.currentPlayer
                    )

                    ? "0 / 1"

                    : "1 / 1";

                $("rerollFortuneButton").disabled =

                    game.secondChanceUsed.includes(
                        game.currentPlayer
                    );

                showElement("choiceScreen");

                break;

            case "fortune":

                title.textContent =
                    "พรแห่งโชคชะตา";

                message.textContent =

                    "คำทำนายสำหรับหมายเลข " +

                    formatNumber(
                        game.currentPlayer
                    );

                $("gameFortuneTitle").textContent =

                    game.pendingDraw.fortune.title;

                $("gameFortuneDescription")
                    .textContent =

                    game.pendingDraw
                        .fortune.description;

                showElement("gameFortuneCard");

                break;

            case "revealed":

                const result =

                    game.history[
                        game.history.length - 1
                    ];

                const isLast =

                    game.completedPlayers.length ===

                    game.totalPlayers;

                title.textContent =
                    "โชคชะตาประทานรางวัล";

                message.textContent =

                    "ขอแสดงความยินดี";

                $("gameGiftMessage").textContent =

                    `หมายเลข ${
                        formatNumber(
                            result.playerNumber
                        )
                    } ได้รับของขวัญจากหมายเลข`;

                $("gameGiftNumber").textContent =

                    formatNumber(
                        result.giftNumber
                    );

                $("gameNextPlayer").textContent =

                    isLast

                    ? "ทุกท่านได้รับของขวัญครบแล้ว!"

                    : `ขอเชิญหมายเลข ${
                        formatNumber(
                            result.giftNumber
                        )
                    } เป็นผู้เสี่ยงเซียมซีคนถัดไป`;

                $("nextPlayerButton").textContent =

                    isLast

                    ? "✦ ฉลองปิดพิธี ✦"

                    : "✦ ผู้เล่นคนถัดไป ✦";

                showElement("gameGiftScreen");

                break;

            case "completed":

                title.textContent =
                    "Royal Fortune 2027";

                message.textContent = "";

                renderHistory();

                showElement(
                    "gameCompletedScreen"
                );

                break;

        }

    }

    /* ==========================================
       GAME HISTORY
    ========================================== */

    function renderHistory() {

        const container = $("gameHistory");

        container.replaceChildren();

        game.history.forEach(result => {

            const row =
                document.createElement("div");

            row.style.cssText = `

                padding: 15px;

                margin: 10px 0;

                border: 1px solid #D6A32955;

                border-radius: 12px;

                background: #48163D;

                color: #FFF9F0;

            `;

            const heading =
                document.createElement("strong");

            heading.style.color = "#FFD447";

            heading.textContent =

                `หมายเลข ${
                    formatNumber(
                        result.playerNumber
                    )
                } → ${
                    formatNumber(
                        result.giftNumber
                    )
                }`;

            const fortune =
                document.createElement("p");

            fortune.style.cssText =

                "margin:8px 0 0;color:#FFF9F0";

            fortune.textContent =
                result.fortune.title;

            row.append(heading, fortune);

            container.appendChild(row);

        });

    }

    /* ==========================================
       GOLD CONFETTI
    ========================================== */

    function launchConfetti(amount = 80) {

        if (

            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches

        ) return;

        const colors = [

            "#FFD447",

            "#FFF3B0",

            "#E5AB17",

            "#FFFCE6",

            "#C18613"

        ];

        for (let i = 0; i < amount; i++) {

            const particle =
                document.createElement("span");

            particle.style.cssText = `

                position: fixed;

                top: -20px;

                left: ${Math.random() * 100}vw;

                width: ${5 + Math.random() * 8}px;

                height: ${7 + Math.random() * 10}px;

                background: ${randomItem(colors)};

                z-index: 9999;

                pointer-events: none;

                border-radius: 2px;

                box-shadow: 0 0 8px #FFD44788;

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

                        transform: `

                            translate(
                                ${Math.random() * 200 - 100}px,
                                110vh
                            )

                            rotate(
                                ${720 + Math.random() * 720}deg
                            )

                        `,

                        opacity: 0

                    }

                ],

                {

                    duration:
                        2000 + Math.random() * 2000,

                    delay:
                        Math.random() * 800,

                    easing: "ease-in"

                }

            );

            animation.onfinish = () =>
                particle.remove();

        }

    }

    /* ==========================================
       ERROR HANDLER
    ========================================== */

    function safeAction(action) {

        return async () => {

            try {

                await action();

            } catch (error) {

                console.error(error);

                alert(error.message);

                if (game) renderGame();

            }

        };

    }

    /* ==========================================
       EVENT CONTROLLERS
    ========================================== */

    function bindGameEvents() {

        $("drawFortuneButton").onclick =

            safeAction(async () => {

                if (game.status === "firstDraw") {

                    await selectFirstPlayer();

                } else {

                    await drawFortune();

                }

            });

        $("acceptFortuneButton").onclick =

            safeAction(acceptFortune);

        $("rerollFortuneButton").onclick =

            safeAction(rerollFortune);

        $("revealGiftButton").onclick =

            safeAction(revealGift);

        $("nextPlayerButton").onclick =

            safeAction(nextPlayer);

        $("restartGameButton").onclick = () => {

            if (

                !confirm(
                    "ต้องการสร้างเกมใหม่หรือไม่?"
                )

            ) return;

            localStorage.removeItem(STORAGE_KEY);

            location.reload();

        };

    }

    /* ==========================================
       INITIALIZE ADMIN INTEGRATION
    ========================================== */

    function initialize() {

        if (!$("firstDrawButton")) return;

        createGameScreen();

        const firstButton =
            $("firstDrawButton");

        firstButton.disabled = false;

        const statusText =

            $("readyScreen")
                .querySelector(".status-text");

        if (statusText) {

            statusText.textContent =

                "ขอเชิญเริ่มพิธีเลือกผู้เล่นคนแรก";

        }

        firstButton.onclick = safeAction(() => {

            const total = Number(

                $("playerCount").textContent

            );

            startFortuneGame(total);

        });

        /* Restore unfinished game */

        const savedGame = loadGame();

        if (

            savedGame &&

            confirm(
                "พบข้อมูลเกมเดิม ต้องการกลับไปเล่นต่อหรือไม่?"
            )

        ) {

            game = savedGame;

            [

                "setupScreen",

                "lobbyScreen",

                "readyScreen",

                "ceremonyScreen"

            ].forEach(id => {

                $(id).classList.add("hidden");

            });

            showElement("fortuneGameScreen");

            renderGame();

        }

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );

    } else {

        initialize();

    }

})();
