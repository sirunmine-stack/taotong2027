
import {
    auth,
    db,
    authReady,
    loginAdmin,
    logoutUser,
    isAdminUser,
    getPlayerJoinURL,
    collection,
    doc,
    setDoc,
    updateDoc,
    onSnapshot,
    runTransaction,
    serverTimestamp
} from "./firebase-config.js";

/* ==========================================
   TAOTONG ROYAL FORTUNE 2027
   ADMIN ONLINE V1.0
========================================== */

const $ = id => document.getElementById(id);

let roomId = null;
let roomRef = null;
let unsubscribeRoom = null;
let unsubscribeRequests = null;
let unsubscribePlayers = null;
let creatingRoom = false;

const ROOM_KEY = "taotong2027_online_room";

const formatNumber = number =>
    String(number).padStart(2, "0");

/* ==========================================
   ADMIN LOGIN SCREEN
========================================== */

function createLoginScreen() {

    const section = document.createElement("section");

    section.id = "adminLoginScreen";
    section.className = "royal-card";

    section.style.cssText = `
        max-width: 520px;
        margin: 35px auto;
    `;

    section.innerHTML = `

        <div class="chapter-label">
            ROYAL ADMIN ACCESS
        </div>

        <h2 class="fortune-title">
            เข้าสู่ระบบผู้ควบคุมเกม
        </h2>

        <p class="fortune-description">
            เฉพาะผู้ดูแลพิธีมหามงคล
        </p>

        <form id="adminLoginForm">

            <div style="
                text-align:left;
                margin-bottom:18px;
            ">

                <label for="adminEmail">
                    อีเมล Admin
                </label>

                <input
                    id="adminEmail"
                    type="email"
                    autocomplete="username"
                    required
                >

            </div>

            <div style="
                text-align:left;
                margin-bottom:25px;
            ">

                <label for="adminPassword">
                    รหัสผ่าน
                </label>

                <input
                    id="adminPassword"
                    type="password"
                    autocomplete="current-password"
                    required
                >

            </div>

            <button
                id="adminLoginButton"
                class="royal-button full-width"
                type="submit">

                ✦ เข้าสู่พิธี ✦

            </button>

        </form>

        <p id="adminLoginError"
           style="
                color:#FFB0B0;
                margin-top:20px;
                overflow-wrap:anywhere;
           ">
        </p>

    `;

    $("setupScreen").before(section);

    $("adminLoginForm").onsubmit =
        handleAdminLogin;

}

/* ==========================================
   LOGIN CONTROLLER
========================================== */

async function handleAdminLogin(event) {

    event.preventDefault();

    $("adminLoginButton").disabled = true;
    $("adminLoginError").textContent = "";

    try {

        await loginAdmin(
            $("adminEmail").value.trim(),
            $("adminPassword").value
        );

        $("adminPassword").value = "";

        await showAdmin();

    } catch (error) {

        $("adminLoginError").textContent =
            error.message;

    } finally {

        $("adminPassword").value = "";
        $("adminLoginButton").disabled = false;

    }

}

async function showAdmin() {

    if (!isAdminUser(auth.currentUser)) {

        throw new Error(
            "บัญชีนี้ไม่มีสิทธิ์ Admin"
        );

    }

    $("adminLoginScreen")
        .classList.add("hidden");

    $("setupScreen")
        .classList.remove("hidden");

    createLogoutButton();

    const previousRoom = localStorage.getItem(
        ROOM_KEY
    );

    if (previousRoom) {

        const resume = confirm(
            "ต้องการกลับเข้าสู่ห้องออนไลน์เดิมหรือไม่?"
        );

        if (resume) {

            await openRoom(previousRoom);

        }

    }

}

/* ==========================================
   LOGOUT
========================================== */

function createLogoutButton() {

    if ($("adminLogoutButton")) return;

    const button =
        document.createElement("button");

    button.id = "adminLogoutButton";
    button.className = "secondary-button";

    button.textContent = "Logout";

    button.style.cssText = `
        padding: 6px 14px;
        font-size: 12px;
        width: auto;
    `;

    button.onclick = async () => {

        if (!confirm("ต้องการออกจากระบบหรือไม่?")) {
            return;
        }

        stopListeners();

        await logoutUser();

        location.reload();

    };

    document.querySelector(".admin-header")
        .appendChild(button);

}

/* ==========================================
   ROOM CREATION
========================================== */

async function createOnlineRoom() {

    if (creatingRoom) return;

    if (!isAdminUser(auth.currentUser)) {

        alert("กรุณาเข้าสู่ระบบ Admin");

        return;

    }

    const total = Number(
        $("playerCount").textContent
    );

    if (
        !Number.isInteger(total) ||
        total < 2 ||
        total > 12
    ) {

        alert("จำนวนผู้เล่นต้องอยู่ระหว่าง 2–12 คน");

        return;

    }

    creatingRoom = true;

    $("createGameButton").disabled = true;

    try {

        const newRoomRef = doc(
            collection(db, "games")
        );

        const newRoomId = newRoomRef.id;

        await setDoc(newRoomRef, {

            gameId: newRoomId,

            title: "Taotong Royal Fortune 2027",

            adminUid: auth.currentUser.uid,

            totalPlayers: total,

            joinedPlayers: 0,

            status: "waiting",

            currentPlayer: null,

            round: 0,

            createdAt: serverTimestamp()

        });

        await openRoom(newRoomId);

    } catch (error) {

        console.error(error);

        alert(
            "สร้างห้องไม่สำเร็จ: " +
            error.message
        );

    } finally {

        creatingRoom = false;

        $("createGameButton").disabled = false;

    }

}

/* ==========================================
   OPEN ONLINE ROOM
========================================== */

async function openRoom(id) {

    stopListeners();

    roomId = id;

    roomRef = doc(
        db,
        "games",
        roomId
    );

    localStorage.setItem(
        ROOM_KEY,
        roomId
    );

    $("setupScreen").classList.add("hidden");
    $("readyScreen").classList.add("hidden");
    $("ceremonyScreen").classList.add("hidden");

    if ($("fortuneGameScreen")) {

        $("fortuneGameScreen")
            .classList.add("hidden");

    }

    $("lobbyScreen").classList.remove("hidden");

    $("startGameButton").disabled = true;

    hideDemoControls();

    createInvitationControls();

    await generateRoomQR();

    listenToRoom();
    listenToJoinRequests();
    listenToPlayers();

}

/* ==========================================
   REMOVE DEMO CONTROLS
========================================== */

function hideDemoControls() {

    const demoPanel =
        $("lobbyScreen")
            .querySelector(".demo-controls");

    if (demoPanel) {

        demoPanel.classList.add("hidden");

    }

}

/* ==========================================
   QR CODE LIBRARY
========================================== */

function loadQRLibrary() {

    return new Promise((resolve, reject) => {

        if (window.QRCode) {

            resolve();

            return;

        }

        const script =
            document.createElement("script");

        script.src =
            "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

        script.onload = resolve;

        script.onerror = () => reject(
            new Error("โหลด QR Code Library ไม่สำเร็จ")
        );

        document.head.appendChild(script);

    });

}

/* ==========================================
   GENERATE REAL QR CODE
========================================== */

async function generateRoomQR() {

    const url = getPlayerJoinURL(roomId);

    const container = $("qrCode");

    container.replaceChildren();

    try {

        await loadQRLibrary();

        new window.QRCode(container, {

            text: url,

            width: 200,

            height: 200,

            colorDark: "#190B25",

            colorLight: "#FFFFFF",

            correctLevel:
                window.QRCode.CorrectLevel.M

        });

    } catch (error) {

        container.textContent =
            "ไม่สามารถสร้าง QR Code ได้";

        console.error(error);

    }

    const label =
        container.nextElementSibling;

    if (label) {

        label.textContent =
            "SCAN TO JOIN · ONLINE ROOM";

    }

    $("invitationLink").value = url;

}

/* ==========================================
   INVITATION CONTROLS
========================================== */

function createInvitationControls() {

    if ($("invitationControls")) return;

    const section =
        document.createElement("div");

    section.id = "invitationControls";

    section.style.margin = "25px 0";

    section.innerHTML = `

        <div class="fortune-label">
            ลิงก์เข้าร่วมกิจกรรม
        </div>

        <input
            id="invitationLink"
            readonly
            style="
                font-size:12px;
                margin:12px 0;
                text-align:center;
            "
        >

        <button
            id="copyInvitationButton"
            class="secondary-button"
            style="font-size:14px">

            คัดลอกลิงก์สำหรับเพื่อน

        </button>

        <p id="invitationStatus"
           class="status-text">
        </p>

        <p id="roomIdDisplay"
           style="
                color:#DEC38D;
                font-size:12px;
                overflow-wrap:anywhere;
           ">
        </p>

    `;

    $("qrCode").after(section);

    $("copyInvitationButton").onclick =
        async () => {

            try {

                await navigator.clipboard.writeText(
                    $("invitationLink").value
                );

                $("invitationStatus").textContent =
                    "คัดลอกลิงก์สำเร็จ";

            } catch (error) {

                $("invitationLink").select();

                $("invitationStatus").textContent =
                    "กรุณาคัดลอกลิงก์ด้วยตนเอง";

            }

        };

}

/* ==========================================
   REAL-TIME ROOM LISTENER
========================================== */

function listenToRoom() {

    unsubscribeRoom = onSnapshot(

        roomRef,

        snapshot => {

            if (!snapshot.exists()) {

                $("lobbyStatus").textContent =
                    "ไม่พบห้องเกม";

                $("startGameButton").disabled = true;

                return;

            }

            const room = snapshot.data();

            const total = room.totalPlayers;

            const joined = room.joinedPlayers;

            $("joinedCounter").textContent =
                `${joined} / ${total}`;

            $("progressFill").style.width =
                `${joined / total * 100}%`;

            $("roomIdDisplay").textContent =
                "ROOM ID: " + roomId;

            const isFull =
                joined === total;

            $("startGameButton").disabled =
                !isFull ||
                room.status !== "waiting";

            if (room.status !== "waiting") {

                $("lobbyStatus").textContent =
                    "ห้องนี้เริ่มกิจกรรมแล้ว";

            } else if (isFull) {

                $("lobbyStatus").textContent =
                    "ผู้มีบุญมาครบแล้ว!";

            } else {

                $("lobbyStatus").textContent =
                    `รอผู้เล่นอีก ${total - joined} คน`;

            }

        },

        error => {

            console.error(error);

            $("lobbyStatus").textContent =
                "ไม่สามารถเชื่อมต่อห้องเกมได้";

            $("startGameButton").disabled = true;

        }

    );

}

/* ==========================================
   PLAYER REGISTRATION LISTENER
========================================== */

function listenToJoinRequests() {

    const activeRoom = roomRef;

    const requestsRef = collection(
        activeRoom,
        "joinRequests"
    );

    unsubscribeRequests = onSnapshot(

        requestsRef,

        snapshot => {

            snapshot.docChanges().forEach(change => {

                if (change.type === "added") {

                    allocatePlayerNumber(
                        activeRoom,
                        change.doc.id
                    ).catch(console.error);

                }

            });

        },

        error => {

            console.error(
                "Join request error",
                error
            );

        }

    );

}

/* ==========================================
   ALLOCATE UNIQUE PLAYER NUMBER
========================================== */

async function allocatePlayerNumber(
    activeRoom,
    uid
) {

    if (!isAdminUser(auth.currentUser)) {
        return;
    }

    const playerRef = doc(
        activeRoom,
        "players",
        uid
    );

    const requestRef = doc(
        activeRoom,
        "joinRequests",
        uid
    );

    const privateRef = doc(
        activeRoom,
        "private",
        "numberPool"
    );

    await runTransaction(db, async transaction => {

        const roomSnapshot =
            await transaction.get(activeRoom);

        const playerSnapshot =
            await transaction.get(playerRef);

        const poolSnapshot =
            await transaction.get(privateRef);

        const requestSnapshot =
            await transaction.get(requestRef);

        if (
            !roomSnapshot.exists() ||
            !requestSnapshot.exists()
        ) return;

        if (playerSnapshot.exists()) {

            transaction.delete(requestRef);

            return;

        }

        const room = roomSnapshot.data();

        if (
            room.status !== "waiting" ||
            room.joinedPlayers >= room.totalPlayers
        ) {

            transaction.update(requestRef, {
                status: "rejected"
            });

            return;

        }

        let availableNumbers =
            poolSnapshot.exists()

            ? poolSnapshot.data().availableNumbers

            : Array.from(
                { length: room.totalPlayers },
                (_, i) => i + 1
            );

        if (!availableNumbers.length) {
            return;
        }

        const randomIndex = Math.floor(
            Math.random() *
            availableNumbers.length
        );

        const assignedNumber =
            availableNumbers[randomIndex];

        availableNumbers =
            availableNumbers.filter(
                number => number !== assignedNumber
            );

        transaction.set(playerRef, {

            uid,

            playerNumber: assignedNumber,

            status: "waiting",

            secondChanceUsed: false,

            hasPlayed: false,

            joinedAt: serverTimestamp()

        });

        transaction.set(privateRef, {

            availableNumbers

        });

        transaction.update(activeRoom, {

            joinedPlayers:
                room.joinedPlayers + 1

        });

        transaction.delete(requestRef);

    });

}

/* ==========================================
   PLAYER COUNT LISTENER
========================================== */

function listenToPlayers() {

    const playersRef = collection(
        roomRef,
        "players"
    );

    unsubscribePlayers = onSnapshot(

        playersRef,

        snapshot => {

            console.log(
                "Registered players:",
                snapshot.size
            );

        },

        console.error

    );

}

/* ==========================================
   START ONLINE GAME
========================================== */

async function startOnlineGame() {

    if (
        !roomRef ||
        !isAdminUser(auth.currentUser)
    ) return;

    $("startGameButton").disabled = true;

    try {

        await runTransaction(

            db,

            async transaction => {

                const snapshot =
                    await transaction.get(roomRef);

                if (!snapshot.exists()) {

                    throw new Error(
                        "ไม่พบห้องเกม"
                    );

                }

                const room = snapshot.data();

                if (room.status !== "waiting") {

                    throw new Error(
                        "ห้องนี้เริ่มกิจกรรมไปแล้ว"
                    );

                }

                if (
                    room.joinedPlayers !==
                    room.totalPlayers
                ) {

                    throw new Error(
                        "ผู้เล่นยังมาไม่ครบ"
                    );

                }

                transaction.update(roomRef, {

                    status: "opening",

                    startedAt: serverTimestamp()

                });

            }

        );

        $("ceremonyScreen")
            .classList.remove("hidden");

        $("enterGameButton")
            .classList.add("hidden");

        const scenes = [

            {
                chapter: "THE AWAKENING",
                title: "เมื่อดวงดาวโคจรมาบรรจบ",
                message:
                    "ประตูแห่งโชคลาภกำลังเปิดออก..."
            },

            {
                chapter: "THE ROYAL BLESSING",
                title:
                    "ขอให้ทุกท่านมั่งคั่ง รุ่งเรือง",
                message:
                    "รับพลังมงคลแห่งปี ๒๕๗๐"
            },

            {
                chapter: "DESTINY AWAITS",
                title:
                    "พิธีเปิดดวงสำเร็จ!",
                message:
                    "เต่าทองมหามงคลประทานพร"
            }

        ];

        for (const scene of scenes) {

            $("ceremonyChapter").textContent =
                scene.chapter;

            $("ceremonyTitle").textContent =
                scene.title;

            $("ceremonyMessage").textContent =
                scene.message;

            await new Promise(resolve =>
                setTimeout(resolve, 2000)
            );

        }

        $("enterGameButton")
            .classList.remove("hidden");

    } catch (error) {

        alert(error.message);

        console.error(error);

        $("startGameButton").disabled = false;

    }

}

/* ==========================================
   ENTER GAME
========================================== */

async function enterOnlineGame() {

    $("enterGameButton").disabled = true;

    try {

        await updateDoc(roomRef, {

            status: "ready"

        });

        $("ceremonyScreen")
            .classList.add("hidden");

        $("lobbyScreen")
            .classList.add("hidden");

        $("readyScreen")
            .classList.remove("hidden");

        $("firstDrawButton").disabled = true;

        const status =
            $("readyScreen")
                .querySelector(".status-text");

        if (status) {

            status.textContent =
                "ห้องออนไลน์พร้อมแล้ว — รอเชื่อมระบบเสี่ยงเซียมซี";

        }

    } catch (error) {

        alert(error.message);

    } finally {

        $("enterGameButton").disabled = false;

    }

}

/* ==========================================
   CLEAN UP LISTENERS
========================================== */

function stopListeners() {

    if (unsubscribeRoom) {

        unsubscribeRoom();

        unsubscribeRoom = null;

    }

    if (unsubscribeRequests) {

        unsubscribeRequests();

        unsubscribeRequests = null;

    }

    if (unsubscribePlayers) {

        unsubscribePlayers();

        unsubscribePlayers = null;

    }

}

/* ==========================================
   REPLACE DEMO EVENTS
========================================== */

function replaceButton(id, handler) {

    const original = $(id);

    const replacement =
        original.cloneNode(true);

    original.replaceWith(replacement);

    replacement.addEventListener(
        "click",
        handler
    );

}

/* ==========================================
   INITIALIZATION
========================================== */

async function initialize() {

    [
        "setupScreen",
        "lobbyScreen",
        "readyScreen",
        "ceremonyScreen",
        "fortuneGameScreen"
    ].forEach(id => {

        if ($(id)) {

            $(id).classList.add("hidden");

        }

    });

    replaceButton(
        "createGameButton",
        createOnlineRoom
    );

    replaceButton(
        "startGameButton",
        startOnlineGame
    );

    replaceButton(
        "enterGameButton",
        enterOnlineGame
    );

    $("firstDrawButton").disabled = true;

    createLoginScreen();

    try {

        await authReady;

        if (isAdminUser(auth.currentUser)) {

            await showAdmin();

        }

    } catch (error) {

        $("adminLoginError").textContent =
            error.message;

    }

}

window.addEventListener("pagehide", stopListeners);

initialize();
