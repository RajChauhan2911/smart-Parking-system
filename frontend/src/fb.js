// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC5R8l84ZV_2jmvgcj5-Dqs-ViPmAllmng",
  authDomain: "smart-parking-system-b164d.firebaseapp.com",
  projectId: "smart-parking-system-b164d",
  storageBucket: "smart-parking-system-b164d.firebasestorage.app",
  messagingSenderId: "480153287210",
  appId: "1:480153287210:web:19fb9cdf922a1e890f6153",
  measurementId: "G-FVLC7T0EL0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const storage = getStorage(app);