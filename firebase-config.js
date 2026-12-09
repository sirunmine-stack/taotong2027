
import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth,
    signInAnonymously,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    setPersistence,
    browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    addDoc,
    onSnapshot,
    runTransaction,
    writeBatch,
    serverTimestamp,
    query,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

/* FIREBASE CONFIGURATION */

const firebaseConfig = {
    apiKey: "AIzaSyDjZWVefR40hYlQk06rASdW6sBkWKbe76E",
    authDomain: "taotong2027.firebaseapp.com",
    projectId: "taotong2027",
    storageBucket: "taotong2027.firebasestorage.app",
    messagingSenderId: "792695226156",
    appId: "1:792695226156:web:e813273d1b187e953ab689"
};

const ADMIN_UID =
    "AxAtYU7HY0d9ZB9ZzGVxwVp3nFu1";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const authReady = (async () => {

    await setPersistence(
        auth,
        browserLocalPersistence
    );

    await auth.authStateReady();

})();

/* WEBSITE */

const BASE_URL =
    "https://sirunmine-stack.github.io/taotong2027/";

const ADMIN_URL = BASE_URL + "admin.html";
const PLAYER_URL = BASE_URL + "player.html";

/* ADMIN PERMISSION */

function isAdminUser(user) {

    return Boolean(
        user && user.uid === ADMIN_UID
    );

}

/* ADMIN LOGIN */

async function loginAdmin(email, password) {

    await authReady;

    const credential =
        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

    if (!isAdminUser(credential.user)) {

        await signOut(auth);

        throw new Error(
            "บัญชีนี้ไม่มีสิทธิ์ควบคุมเกม"
        );

    }

    return credential.user;

}

/* PLAYER LOGIN */

async function loginPlayer() {

    await authReady;

    if (auth.currentUser) {

        return auth.currentUser;

    }

    const credential =
        await signInAnonymously(auth);

    return credential.user;

}

/* LOGOUT */

async function logoutUser() {

    await authReady;
    await signOut(auth);

}

/* PLAYER INVITATION LINK */

function getPlayerJoinURL(gameId) {

    const url = new URL(PLAYER_URL);

    url.searchParams.set("room", gameId);

    return url.toString();

}

/* EXPORT */

export {

    app,
    auth,
    db,
    authReady,

    ADMIN_UID,

    BASE_URL,
    ADMIN_URL,
    PLAYER_URL,

    loginAdmin,
    loginPlayer,
    logoutUser,
    isAdminUser,
    getPlayerJoinURL,

    onAuthStateChanged,
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    addDoc,
    onSnapshot,
    runTransaction,
    writeBatch,
    serverTimestamp,
    query,
    where

};
