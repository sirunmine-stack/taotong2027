
import {
    auth,
    db,
    loginPlayer,
    doc,
    getDoc,
    setDoc,
    onSnapshot,
    serverTimestamp
} from "./firebase-config.js";

/* ==========================================
   TAOTONG ROYAL FORTUNE 2027
   PLAYER ONLINE V1.0
========================================== */

const $ = id => document.getElementById(id);

const roomId = new URLSearchParams(
    window.location.search
).get("room");

let currentUser = null;
let roomData = null;
let playerData = null;
let resultData = null;
let requestData = null;

let listeners = [];

const formatNumber = number =>
    String(number).padStart(2, "0");

/* ==========================================
   HIDE DEVELOPMENT CONTROLS
========================================== */

function hideDemoControls() {

    document.querySelectorAll(".demo-panel")
        .forEach(element => {

            element.classList.add("hidden");

        });

    [
        "simulateScan",
        "simulateTurn",
        "simulateDrawing",
        "simulateResult",
        "simulateNewDevice"
    ].forEach(id => {

        if ($(id)) {

            $(id).disabled = true;

        }

    });

}

/* ==========================================
   SCREEN CONTROLLER
========================================== */

function showOnlineScreen(screenId) {

    [
        "waitingScreen",
        "turnScreen",
        "drawingScreen",
        "resultScreen"
    ].forEach(id => {

        $(id).classList.toggle(
            "hidden",
            id !== screenId
        );

    });

    $("saveFortuneButton")
        .classList.toggle(
            "hidden",
            screenId !== "resultScreen"
        );

}

/* ==========================================
   WAITING MESSAGE
========================================== */

function showWaiting(
    title,
    message,
    notice = "",
    loading = true
) {

    showOnlineScreen("waitingScreen");

    const screen = $("waitingScreen");

    screen.querySelector(
        ".player-state-title"
    ).textContent = title;

    screen.querySelector(
        ".player-state-message"
    ).textContent = message;

    const dots = screen.querySelector(
        ".loading-dots"
    );

    if (dots) {

        dots.classList.toggle(
            "hidden",
            !loading
        );

    }

    $("playerNotice").textContent = notice;

}

/* ==========================================
   CONNECTION ERROR
========================================== */

function showError(error) {

    console.error(error);

    showWaiting(

        "ไม่สามารถเชื่อมต่อได้",

        error.message ||
        "กรุณาลองเปิดลิงก์อีกครั้ง",

        "โปรดตรวจสอบอินเทอร์เน็ต " +
        "หรือติดต่อผู้ควบคุมเกม",

        false

    );

    $("playerNotice").style.color =
        "#FFB0B0";

}

/* ==========================================
   RESTORE RESULT FOR IG STORY EXPORT
========================================== */

function showFortuneResult() {

    if (!playerData || !resultData) return;

    const fortune = resultData.fortune;

    if (

        !fortune ||
        !fortune.title ||
        !fortune.description ||
        !Number.isInteger(resultData.giftNumber)

    ) {

        showError(
            new Error("ข้อมูลคำทำนายไม่สมบูรณ์")
        );

        return;

    }

    $("fortuneTitle").textContent =
        fortune.title;

    $("fortuneDescription").textContent =
        fortune.description;

    $("giftNumber").textContent =
        formatNumber(resultData.giftNumber);

    // Connect with the existing PNG export system
    // in player.html.

    if (window.onlinePlayerUI) {

        window.onlinePlayerUI.setPlayer({

            number: playerData.playerNumber,

            status: "completed",

            fortune: {

                title: fortune.title,

                description:
                    fortune.description,

                giftNumber:
                    resultData.giftNumber

            }

        });

    }

    showOnlineScreen("resultScreen");

    $("saveFortuneButton").disabled =

        !window.onlinePlayerUI;

    $("playerNotice").textContent =
        "ท่านสามารถกลับมาเปิดดูใบเซียมซีเดิม " +
        "ผ่านลิงก์นี้ได้";

}

/* ==========================================
   RENDER PLAYER FROM FIREBASE
========================================== */

function renderOnlinePlayer() {

    $("playerNotice").style.color =
        "#FFE5A3";

    /* PLAYER HAS NOT RECEIVED A NUMBER */

    if (!playerData) {

        $("myNumber").textContent = "--";

        if (
            requestData?.status === "rejected"
        ) {

            showWaiting(

                "ไม่สามารถเข้าร่วมพิธีได้",

                "ห้องนี้เต็มหรือเริ่มกิจกรรมแล้ว",

                "กรุณาติดต่อผู้ควบคุมเกม",

                false

            );

            return;

        }

        if (

            roomData &&

            (
                roomData.status !== "waiting" ||
                roomData.joinedPlayers >=
                roomData.totalPlayers
            )

        ) {

            showWaiting(

                "ห้องนี้ปิดรับผู้เล่นแล้ว",

                "ไม่พบหมายเลขประจำตัวของท่าน",

                "กรุณาติดต่อผู้ควบคุมเกม",

                false

            );

            return;

        }

        showWaiting(

            "โชคชะตากำลังเลือกท่าน",

            "ระบบกำลังสุ่มหมายเลขประจำตัว",

            "โปรดเปิดหน้านี้ไว้"

        );

        return;

    }

    /* SHOW PERSONAL NUMBER */

    $("myNumber").textContent =
        formatNumber(
            playerData.playerNumber
        );

    /* COMPLETED RESULT ALWAYS TAKES PRIORITY */

    if (resultData) {

        showFortuneResult();

        return;

    }

    if (!roomData) return;

    /* WAITING LOBBY */

    if (roomData.status === "waiting") {

        showWaiting(

            "ท่านได้รับหมายเลขแล้ว",

            "โปรดรอผู้มีบุญท่านอื่นเข้าร่วมพิธี",

            "กรุณาจดจำหมายเลขประจำตัวของท่าน"

        );

        return;

    }

    /* CINEMATIC OPENING */

    if (roomData.status === "opening") {

        showWaiting(

            "ประตูแห่งโชคลาภกำลังเปิดออก",

            "ขอเชิญทุกท่านรับชมพิธีที่จอกลาง",

            "ROYAL FORTUNE 2027"

        );

        return;

    }

    /* GAME FINISHED */

    if (roomData.status === "completed") {

        showWaiting(

            "พิธีมหามงคลสำเร็จแล้ว",

            "กำลังเรียกข้อมูลใบเซียมซีของท่าน",

            "หากไม่พบผล กรุณาติดต่อ Admin"

        );

        return;

    }

    /* CHECK CURRENT PLAYER */

    const isMyTurn =

        roomData.currentPlayer ===

        playerData.playerNumber;

    if (isMyTurn) {

        const drawingStatuses = [

            "drawing",
            "choice",
            "fortune",
            "countdown"

        ];

        if (

            drawingStatuses.includes(
                roomData.phase
            ) ||

            drawingStatuses.includes(
                roomData.status
            )

        ) {

            showOnlineScreen(
                "drawingScreen"
            );

            $("playerNotice").textContent =
                "โปรดติดตามผลที่จอกลาง";

        } else {

            showOnlineScreen(
                "turnScreen"
            );

            $("playerNotice").textContent =
                "เชิญท่านไปเสี่ยงเซียมซี";

        }

        return;

    }

    /* WAIT FOR THE NEXT TURN */

    showWaiting(

        "โชคชะตากำลังเดินทางมาหาท่าน",

        "โปรดรอจนกว่าจะถึงหมายเลขของท่าน",

        "ติดตามการเสี่ยงเซียมซีได้ที่จอกลาง"

    );

}

/* ==========================================
   FIREBASE REAL-TIME LISTENERS
========================================== */

function startListeners(
    roomRef,
    playerRef,
    resultRef,
    requestRef
) {

    stopListeners();

    // Public room status

    listeners.push(

        onSnapshot(

            roomRef,

            snapshot => {

                if (!snapshot.exists()) {

                    showError(
                        new Error("ไม่พบห้องเกม")
                    );

                    return;

                }

                roomData = snapshot.data();

                renderOnlinePlayer();

            },

            showError

        )

    );

    // Private personal number

    listeners.push(

        onSnapshot(

            playerRef,

            snapshot => {

                playerData = snapshot.exists()

                    ? snapshot.data()

                    : null;

                renderOnlinePlayer();

            },

            showError

        )

    );

    // Personal fortune result

    listeners.push(

        onSnapshot(

            resultRef,

            snapshot => {

                resultData = snapshot.exists()

                    ? snapshot.data()

                    : null;

                renderOnlinePlayer();

            },

            showError

        )

    );

    // Registration request status

    listeners.push(

        onSnapshot(

            requestRef,

            snapshot => {

                requestData = snapshot.exists()

                    ? snapshot.data()

                    : null;

                renderOnlinePlayer();

            },

            showError

        )

    );

}

/* ==========================================
   STOP LISTENERS
========================================== */

function stopListeners() {

    listeners.forEach(unsubscribe => {

        unsubscribe();

    });

    listeners = [];

}

/* ==========================================
   AUTOMATIC PLAYER REGISTRATION
========================================== */

async function joinRoom() {

    if (

        !roomId ||

        !/^[A-Za-z0-9_-]{1,100}$/.test(roomId)

    ) {

        showWaiting(

            "ไม่พบห้องมหามงคล",

            "กรุณาสแกน QR Code จากจอกลาง",

            "ลิงก์นี้ไม่มี Room ID ที่ถูกต้อง",

            false

        );

        return;

    }

    /* AUTO LOGIN */

    showWaiting(

        "กำลังเข้าสู่พิธีมหามงคล",

        "โปรดรอสักครู่",

        "กำลังเชื่อมต่อระบบ"

    );

    currentUser = await loginPlayer();

    const uid = currentUser.uid;

    const roomRef = doc(
        db,
        "games",
        roomId
    );

    const playerRef = doc(
        roomRef,
        "players",
        uid
    );

    const resultRef = doc(
        roomRef,
        "results",
        uid
    );

    const requestRef = doc(
        roomRef,
        "joinRequests",
        uid
    );

    /* CHECK ROOM */

    const roomSnapshot =
        await getDoc(roomRef);

    if (!roomSnapshot.exists()) {

        throw new Error(
            "ไม่พบห้องเกม กรุณาสแกน QR Code ใหม่"
        );

    }

    roomData = roomSnapshot.data();

    /* CHECK EXISTING PLAYER */

    const playerSnapshot =
        await getDoc(playerRef);

    if (playerSnapshot.exists()) {

        playerData = playerSnapshot.data();

        const resultSnapshot =
            await getDoc(resultRef);

        resultData = resultSnapshot.exists()

            ? resultSnapshot.data()

            : null;

        startListeners(

            roomRef,
            playerRef,
            resultRef,
            requestRef

        );

        renderOnlinePlayer();

        return;

    }

    /* CHECK IF ROOM STILL ACCEPTS PLAYERS */

    if (

        roomData.status !== "waiting" ||

        roomData.joinedPlayers >=
        roomData.totalPlayers

    ) {

        renderOnlinePlayer();

        return;

    }

    /* CHECK EXISTING REQUEST */

    const requestSnapshot =
        await getDoc(requestRef);

    requestData = requestSnapshot.exists()

        ? requestSnapshot.data()

        : null;

    /* LISTEN BEFORE SENDING REQUEST */

    startListeners(

        roomRef,
        playerRef,
        resultRef,
        requestRef

    );

    /* NEW REGISTRATION REQUEST */

    if (!requestSnapshot.exists()) {

        try {

            await setDoc(requestRef, {

                uid,

                createdAt: serverTimestamp()

            });

        } catch (error) {

            // Another tab or Admin may already
            // have processed this registration.

            const latestPlayer =
                await getDoc(playerRef);

            const latestRequest =
                await getDoc(requestRef);

            if (latestPlayer.exists()) {

                playerData =
                    latestPlayer.data();

            } else if (
                latestRequest.exists()
            ) {

                requestData =
                    latestRequest.data();

            } else {

                throw error;

            }

        }

    }

    renderOnlinePlayer();

}

/* ==========================================
   INITIALIZATION
========================================== */

async function initialize() {

    hideDemoControls();

    $("myNumber").textContent = "--";

    try {

        await joinRoom();

    } catch (error) {

        showError(error);

    }

}

// Reconnect when returning from browser cache.

window.addEventListener(

    "pageshow",

    event => {

        if (event.persisted) {

            initialize();

        }

    }

);

window.addEventListener(

    "pagehide",

    stopListeners

);

initialize();

/* END — PLAYER ONLINE V1.0 */
import "./lucky-draw.js?v=1";
