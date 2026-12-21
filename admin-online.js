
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
    getDoc,
    setDoc,
    updateDoc,
    onSnapshot,
    runTransaction,
    serverTimestamp
} from "./firebase-config.js";

/* TAOTONG ADMIN ONLINE V1.2 */

const $ = id => document.getElementById(id);
const ROOM_KEY = "taotong2027_online_room";

let roomId = null;
let roomRef = null;
let unsubscribeRoom = null;
let unsubscribeRequests = null;
let unsubscribePlayers = null;
let creatingRoom = false;
let startingGame = false;
let qrLibraryPromise = null;

const processingRequests = new Set();
let allocationQueue = Promise.resolve();

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function showScreen(screenId) {
    const screens = [
        "adminLoginScreen",
        "setupScreen",
        "lobbyScreen",
        "readyScreen",
        "ceremonyScreen",
        "fortuneGameScreen"
    ];

    screens.forEach(id => {
        const element = $(id);
        if (element) {
            element.classList.toggle("hidden", id !== screenId);
        }
    });
}

/* ADMIN LOGIN */

function createLoginScreen() {
    if ($("adminLoginScreen")) return;

    const section = document.createElement("section");

    section.id = "adminLoginScreen";
    section.className = "royal-card";
    section.style.cssText = "max-width:520px;margin:35px auto;";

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
            <div style="text-align:left;margin-bottom:18px;">
                <label for="adminEmail">อีเมล Admin</label>
                <input id="adminEmail"
                       type="email"
                       autocomplete="username"
                       required>
            </div>

            <div style="text-align:left;margin-bottom:25px;">
                <label for="adminPassword">รหัสผ่าน</label>
                <input id="adminPassword"
                       type="password"
                       autocomplete="current-password"
                       required>
            </div>

            <button id="adminLoginButton"
                    class="royal-button full-width"
                    type="submit">
                ✦ เข้าสู่พิธี ✦
            </button>
        </form>

        <p id="adminLoginError"
           style="color:#FFB0B0;margin-top:20px;overflow-wrap:anywhere;">
        </p>

        <p style="color:#DEC38D;font-size:12px;margin-top:20px;">
            ADMIN ONLINE V1.2
        </p>
    `;

    $("setupScreen").before(section);
    $("adminLoginForm").onsubmit = handleAdminLogin;
}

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
        console.error(error);
        $("adminLoginError").textContent = error.message;
        showScreen("adminLoginScreen");

    } finally {
        $("adminPassword").value = "";
        $("adminLoginButton").disabled = false;
    }
}

async function showAdmin() {
    if (!isAdminUser(auth.currentUser)) {
        throw new Error("บัญชีนี้ไม่มีสิทธิ์ Admin");
    }

    showScreen("setupScreen");
    createLogoutButton();

    const previousRoom = localStorage.getItem(ROOM_KEY);

    if (previousRoom) {
        const resume = confirm(
            "พบห้องเกมออนไลน์เดิม ต้องการกลับเข้าสู่ห้องเดิมหรือไม่?"
        );

        if (resume) {
            await openRoom(previousRoom);
        }
    }
}

function createLogoutButton() {
    if ($("adminLogoutButton")) return;

    const button = document.createElement("button");

    button.id = "adminLogoutButton";
    button.className = "secondary-button";
    button.textContent = "Logout";
    button.style.cssText = "padding:6px 14px;font-size:12px;width:auto;";

    button.onclick = async () => {
        if (!confirm("ต้องการออกจากระบบหรือไม่?")) return;

        try {
            await logoutUser();
            stopListeners();
            location.reload();

        } catch (error) {
            alert(error.message);
        }
    };

    document.querySelector(".admin-header").appendChild(button);
}

/* CREATE ONLINE ROOM: 2–50 PLAYERS */

async function createOnlineRoom() {
    if (creatingRoom) return;

    if (!isAdminUser(auth.currentUser)) {
        alert("กรุณาเข้าสู่ระบบ Admin");
        return;
    }

    const countField = $("playerCount");

    const total = Number(
        countField.tagName === "INPUT"
            ? countField.value
            : countField.textContent
    );

    if (!Number.isInteger(total) || total < 2 || total > 50) {
        alert("จำนวนผู้เล่นต้องอยู่ระหว่าง 2–50 คน");
        return;
    }

    if (
        typeof validateFortuneCollection !== "function" ||
        !validateFortuneCollection(total)
    ) {
        alert(
            "จำนวนคำทำนายไม่เพียงพอหรือข้อมูลมีปัญหา กรุณาโหลดหน้าใหม่และตรวจสอบไฟล์ fortunes.js"
        );
        return;
    }

    creatingRoom = true;
    $("createGameButton").disabled = true;

    try {
        const newRoomRef = doc(collection(db, "games"));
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
        alert("สร้างห้องไม่สำเร็จ: " + error.message);

    } finally {
        creatingRoom = false;
        $("createGameButton").disabled = false;
    }
}

/* OPEN ROOM */

async function openRoom(id) {
    stopListeners();

    const targetRef = doc(db, "games", id);
    const snapshot = await getDoc(targetRef);

    if (!snapshot.exists()) {
        localStorage.removeItem(ROOM_KEY);
        showScreen("setupScreen");
        alert("ไม่พบห้องเกมเดิม");
        return;
    }

    const room = snapshot.data();

    roomId = id;
    roomRef = targetRef;

    localStorage.setItem(ROOM_KEY, roomId);

    const countField = $("playerCount");

    if (countField.tagName === "INPUT") {
        countField.value = room.totalPlayers;
        countField.dispatchEvent(new Event("input"));
    } else {
        countField.textContent = room.totalPlayers;
    }

    hideDemoControls();
    createInvitationControls();

    $("startGameButton").disabled = true;

    if (room.status === "waiting") {
        showScreen("lobbyScreen");
        renderLobby(room);

        listenToRoom();
        listenToJoinRequests();
        listenToPlayers();

        await generateRoomQR();

    } else if (room.status === "opening") {
        showScreen("ceremonyScreen");

        $("ceremonyChapter").textContent = "DESTINY AWAITS";
        $("ceremonyTitle").textContent = "พิธีเปิดดวงสำเร็จ!";
        $("ceremonyMessage").textContent = "เต่าทองมหามงคลประทานพร";

        $("enterGameButton").classList.remove("hidden");

    } else if (room.status === "ready") {
        showReadyScreen();

    } else {
        showScreen("setupScreen");

        alert(
            "ห้องนี้เริ่มเล่นหรือจบกิจกรรมแล้ว ระบบกู้คืนระหว่างเกมยังไม่เปิดใช้งาน"
        );
    }
}

function hideDemoControls() {
    const demoPanel = $("lobbyScreen").querySelector(".demo-controls");

    if (demoPanel) {
        demoPanel.classList.add("hidden");
    }

    [
        "simulateJoinButton",
        "simulateAllButton",
        "backButton"
    ].forEach(id => {
        if ($(id)) {
            $(id).disabled = true;
            $(id).classList.add("hidden");
        }
    });
}

/* QR CODE LIBRARY */

function loadQRLibrary() {
    if (window.QRCode) {
        return Promise.resolve();
    }

    if (qrLibraryPromise) {
        return qrLibraryPromise;
    }

    qrLibraryPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src =
            "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

        script.onload = () => {
            if (window.QRCode) {
                resolve();
            } else {
                reject(new Error("ไม่พบ QR Code Library"));
            }
        };

        script.onerror = () => {
            reject(new Error("โหลด QR Code Library ไม่สำเร็จ"));
        };

        document.head.appendChild(script);

    }).catch(error => {
        qrLibraryPromise = null;
        throw error;
    });

    return qrLibraryPromise;
}

/* INVITATION LINK */

function createInvitationControls() {
    if ($("invitationControls")) {
        if ($("invitationLink")) return;
        $("invitationControls").remove();
    }

    const section = document.createElement("div");

    section.id = "invitationControls";

    section.style.cssText = `
        margin:25px 0;
        padding:20px;
        border:1px solid #D6A32966;
        border-radius:16px;
        background:#190B2555;
    `;

    section.innerHTML = `
        <div class="fortune-label"
             style="color:#FFE5A3;font-size:16px;">
            ลิงก์เข้าร่วมกิจกรรม
        </div>

        <input id="invitationLink"
               type="text"
               readonly
               aria-label="ลิงก์เข้าร่วมกิจกรรม"
               style="font-size:13px;margin:15px 0;text-align:center;color:#FFF9F0;background:#210D28;">

        <button id="copyInvitationButton"
                class="secondary-button"
                type="button"
                style="font-size:15px;width:100%;margin-bottom:12px;">
            คัดลอกลิงก์สำหรับเพื่อน
        </button>

        <a id="openInvitationButton"
           target="_blank"
           rel="noopener noreferrer"
           class="secondary-button"
           style="display:block;width:100%;font-size:14px;text-align:center;">
            ทดลองเปิดหน้า Player
        </a>

        <p id="invitationStatus"
           style="color:#FFF9F0;font-size:14px;margin:15px 0 0;">
        </p>

        <p id="roomIdDisplay"
           style="color:#DEC38D;font-size:11px;margin:15px 0 0;overflow-wrap:anywhere;">
        </p>
    `;

    $("joinedCounter").before(section);

    $("copyInvitationButton").onclick = async () => {
        const input = $("invitationLink");

        try {
            await navigator.clipboard.writeText(input.value);

            $("invitationStatus").textContent =
                "✓ คัดลอกลิงก์สำเร็จ ส่งให้เพื่อนได้เลย";

            $("invitationStatus").style.color = "#7FFFA2";

        } catch (error) {
            input.focus();
            input.select();
            input.setSelectionRange(0, input.value.length);

            $("invitationStatus").textContent =
                "กรุณาคัดลอกลิงก์จากช่องด้านบน";

            $("invitationStatus").style.color = "#FFE5A3";
        }
    };
}

/* GENERATE QR CODE */

async function generateRoomQR() {
    const activeRoomId = roomId;
    const url = getPlayerJoinURL(activeRoomId);
    const container = $("qrCode");

    createInvitationControls();

    $("invitationLink").value = url;
    $("openInvitationButton").href = url;
    $("roomIdDisplay").textContent = "ROOM ID: " + activeRoomId;
    $("invitationStatus").textContent = "";

    const labels = $("lobbyScreen").querySelectorAll(".status-text");

    labels.forEach(label => {
        if (label.textContent.includes("QR Code ตัวอย่าง")) {
            label.textContent = "SCAN TO JOIN · ONLINE ROOM";
        }
    });

    container.replaceChildren();

    container.style.cssText = `
        width:360px;
        max-width:100%;
        padding:32px;
        margin:25px auto;
        border:3px solid #FFD447;
        border-radius:18px;
        background:#FFFFFF;
        box-shadow:0 0 30px #FFD44744;
        box-sizing:border-box;
    `;

    container.textContent = "กำลังสร้าง QR Code...";
    container.style.color = "#333333";

    try {
        await loadQRLibrary();

        if (activeRoomId !== roomId) return;

        container.replaceChildren();

        new window.QRCode(container, {
            text: url,
            width: 328,
            height: 328,
            colorDark: "#000000",
            colorLight: "#FFFFFF",
            correctLevel: window.QRCode.CorrectLevel.M
        });

        container.querySelectorAll("img, canvas").forEach(element => {
            element.style.width = "100%";
            element.style.height = "auto";
            element.style.maxWidth = "100%";
            element.style.imageRendering = "pixelated";
        });

    } catch (error) {
        if (activeRoomId !== roomId) return;

        console.error(error);

        container.textContent = "ไม่สามารถสร้าง QR Code ได้";

        $("invitationStatus").textContent =
            "สามารถใช้ลิงก์เข้าร่วมด้านล่างแทนได้";

        $("invitationStatus").style.color = "#FFE5A3";
    }
}

/* LOBBY */

function renderLobby(room) {
    const total = room.totalPlayers;
    const joined = room.joinedPlayers;

    $("joinedCounter").textContent = `${joined} / ${total}`;
    $("progressFill").style.width = `${joined / total * 100}%`;

    if ($("roomIdDisplay")) {
        $("roomIdDisplay").textContent = "ROOM ID: " + roomId;
    }

    const isFull = joined === total;

    $("startGameButton").disabled =
        startingGame || !isFull || room.status !== "waiting";

    if (room.status !== "waiting") {
        $("lobbyStatus").textContent = "ห้องนี้เริ่มกิจกรรมแล้ว";
    } else if (isFull) {
        $("lobbyStatus").textContent = "ผู้มีบุญมาครบแล้ว!";
    } else {
        $("lobbyStatus").textContent = `รอผู้เล่นอีก ${total - joined} คน`;
    }

    $("lobbyStatus").style.color = "#FFF9F0";
}

function listenToRoom() {
    const activeRoom = roomRef;

    unsubscribeRoom = onSnapshot(
        activeRoom,

        snapshot => {
            if (roomRef !== activeRoom) return;

            if (!snapshot.exists()) {
                $("lobbyStatus").textContent = "ไม่พบห้องเกม";
                $("startGameButton").disabled = true;
                return;
            }

            renderLobby(snapshot.data());
        },

        error => {
            console.error(error);

            $("lobbyStatus").textContent =
                "เชื่อมต่อห้องเกมไม่สำเร็จ: " + error.message;

            $("startGameButton").disabled = true;
        }
    );
}

/* JOIN REQUEST QUEUE */

function listenToJoinRequests() {
    const activeRoom = roomRef;

    const requestsRef = collection(activeRoom, "joinRequests");

    unsubscribeRequests = onSnapshot(
        requestsRef,

        snapshot => {
            if (roomRef !== activeRoom) return;

            snapshot.docs.forEach(request => {
                if (request.data().status === "rejected") return;

                const key = activeRoom.id + "/" + request.id;

                if (processingRequests.has(key)) return;

                processingRequests.add(key);

                allocationQueue = allocationQueue
                    .then(() => {
                        if (roomRef !== activeRoom) return;

                        return allocatePlayerNumber(
                            activeRoom,
                            request.id
                        );
                    })
                    .catch(error => {
                        console.error(error);

                        $("lobbyStatus").textContent =
                            "จัดสรรหมายเลขไม่สำเร็จ กรุณา Refresh เพื่อทดลองอีกครั้ง";
                    })
                    .finally(() => {
                        processingRequests.delete(key);
                    });
            });
        },

        error => {
            console.error("Join request error", error);

            $("lobbyStatus").textContent =
                "ไม่สามารถรับคำขอเข้าร่วมได้";
        }
    );
}

/* UNIQUE PLAYER NUMBER */

async function allocatePlayerNumber(activeRoom, uid) {
    if (!isAdminUser(auth.currentUser)) return;

    const playerRef = doc(activeRoom, "players", uid);
    const requestRef = doc(activeRoom, "joinRequests", uid);
    const privateRef = doc(activeRoom, "private", "numberPool");

    await runTransaction(db, async transaction => {
        const roomSnapshot = await transaction.get(activeRoom);
        const playerSnapshot = await transaction.get(playerRef);
        const poolSnapshot = await transaction.get(privateRef);
        const requestSnapshot = await transaction.get(requestRef);

        if (!roomSnapshot.exists() || !requestSnapshot.exists()) {
            return;
        }

        if (playerSnapshot.exists()) {
            transaction.delete(requestRef);
            return;
        }

        if (requestSnapshot.data().status === "rejected") {
            return;
        }

        const room = roomSnapshot.data();

        if (
            room.status !== "waiting" ||
            room.joinedPlayers >= room.totalPlayers
        ) {
            transaction.update(requestRef, {
                status: "rejected",
                reason: "room_closed"
            });

            return;
        }

        let availableNumbers = poolSnapshot.exists()
            ? poolSnapshot.data().availableNumbers
            : Array.from(
                { length: room.totalPlayers },
                (_, i) => i + 1
            );

        if (!availableNumbers.length) {
            throw new Error("ไม่มีหมายเลขเหลือในระบบ");
        }

        const randomIndex = Math.floor(
            Math.random() * availableNumbers.length
        );

        const assignedNumber = availableNumbers[randomIndex];

        availableNumbers = availableNumbers.filter(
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
            joinedPlayers: room.joinedPlayers + 1
        });

        transaction.delete(requestRef);
    });
}

function listenToPlayers() {
    const playersRef = collection(roomRef, "players");

    unsubscribePlayers = onSnapshot(
        playersRef,

        snapshot => {
            console.log("Registered players:", snapshot.size);
        },

        error => {
            console.error("Player listener error", error);
        }
    );
}

/* OPENING CEREMONY */

async function startOnlineGame() {
    if (
        startingGame ||
        !roomRef ||
        !isAdminUser(auth.currentUser)
    ) return;

    startingGame = true;
    $("startGameButton").disabled = true;

    const activeRoom = roomRef;

    try {
        await runTransaction(db, async transaction => {
            const snapshot = await transaction.get(activeRoom);

            if (!snapshot.exists()) {
                throw new Error("ไม่พบห้องเกม");
            }

            const room = snapshot.data();

            if (room.status !== "waiting") {
                throw new Error("ห้องนี้เริ่มกิจกรรมไปแล้ว");
            }

            if (room.joinedPlayers !== room.totalPlayers) {
                throw new Error("ผู้เล่นยังมาไม่ครบ");
            }

            transaction.update(activeRoom, {
                status: "opening",
                startedAt: serverTimestamp()
            });
        });

        showScreen("ceremonyScreen");

        $("enterGameButton").classList.add("hidden");

        const scenes = [
            {
                chapter: "THE AWAKENING",
                title: "เมื่อดวงดาวโคจรมาบรรจบ",
                message: "ประตูแห่งโชคลาภกำลังเปิดออก..."
            },
            {
                chapter: "THE ROYAL BLESSING",
                title: "ขอให้ทุกท่านมั่งคั่ง รุ่งเรือง",
                message: "รับพลังมงคลแห่งปี ๒๕๗๐"
            },
            {
                chapter: "DESTINY AWAITS",
                title: "พิธีเปิดดวงสำเร็จ!",
                message: "เต่าทองมหามงคลประทานพร"
            }
        ];

        for (const scene of scenes) {
            $("ceremonyChapter").textContent = scene.chapter;
            $("ceremonyTitle").textContent = scene.title;
            $("ceremonyMessage").textContent = scene.message;

            await delay(2000);
        }

        $("enterGameButton").classList.remove("hidden");

    } catch (error) {
        console.error(error);
        alert(error.message);

    } finally {
        startingGame = false;

        if (roomRef === activeRoom) {
            try {
                const latest = await getDoc(activeRoom);

                if (latest.exists()) {
                    renderLobby(latest.data());
                }
            } catch (error) {
                console.error(error);
            }
        }
    }
}

function showReadyScreen() {
    showScreen("readyScreen");

    $("firstDrawButton").disabled = true;

    const status = $("readyScreen").querySelector(".status-text");

    if (status) {
        status.textContent =
            "ห้องออนไลน์พร้อมแล้ว — รอเชื่อมระบบเสี่ยงเซียมซี";
    }
}

async function enterOnlineGame() {
    if (!roomRef || !isAdminUser(auth.currentUser)) return;

    $("enterGameButton").disabled = true;

    try {
        await runTransaction(db, async transaction => {
            const snapshot = await transaction.get(roomRef);

            if (
                !snapshot.exists() ||
                snapshot.data().status !== "opening"
            ) {
                throw new Error("สถานะห้องเกมไม่ถูกต้อง");
            }

            transaction.update(roomRef, {
                status: "ready"
            });
        });

        showReadyScreen();

    } catch (error) {
        alert(error.message);
        console.error(error);

    } finally {
        $("enterGameButton").disabled = false;
    }
}

/* CLEANUP */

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

function replaceButton(id, handler) {
    const original = $(id);

    if (!original) return;

    const replacement = original.cloneNode(true);

    original.replaceWith(replacement);
    replacement.addEventListener("click", handler);
}

function returnToSetup() {
    if (!confirm(
        "ต้องการกลับไปสร้างห้องใหม่หรือไม่? ห้องเดิมจะยังอยู่ในฐานข้อมูล"
    )) return;

    stopListeners();

    localStorage.removeItem(ROOM_KEY);

    location.reload();
}

/* INITIALIZE */

async function initialize() {
    createLoginScreen();
    showScreen("adminLoginScreen");

    replaceButton("createGameButton", createOnlineRoom);
    replaceButton("startGameButton", startOnlineGame);
    replaceButton("enterGameButton", enterOnlineGame);
    replaceButton("resetButton", returnToSetup);

    $("firstDrawButton").disabled = true;

    hideDemoControls();

    try {
        await authReady;

        if (isAdminUser(auth.currentUser)) {
            await showAdmin();
        }

    } catch (error) {
        console.error(error);

        showScreen("adminLoginScreen");

        $("adminLoginError").textContent = error.message;
    }
}

initialize();
