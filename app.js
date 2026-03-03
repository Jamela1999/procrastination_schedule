// Firebase Configuration
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDaF9TVDZJFiCJCBPIQrXhfilzoFba-LBk",
    authDomain: "procrastinator-schedule.firebaseapp.com",
    projectId: "procrastinator-schedule",
    storageBucket: "procrastinator-schedule.firebasestorage.app",
    messagingSenderId: "422409241612",
    appId: "1:422409241612:web:e8b2b0c1a7c60c45841a29",
    measurementId: "G-VZY0Q8QF64"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const tasksCol = collection(db, "tasks");

// Data Logic
let tasks = [];

// DOM Elements
const navLinks = document.querySelectorAll('.nav-links li');
const pages = document.querySelectorAll('.page');
const taskList = document.getElementById('task-list');
const taskInput = document.getElementById('new-task-input');
const hourInput = document.getElementById('task-hours');
const addTaskBtn = document.getElementById('add-task-btn');

const timerDisplay = document.getElementById('timer-display');
const timerStatus = document.getElementById('timer-status');
const startTimerBtn = document.getElementById('start-timer');
const resetTimerBtn = document.getElementById('reset-timer');

const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendChatBtn = document.getElementById('send-chat-btn');

// Navigation
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navLinks.forEach(l => l.classList.remove('active'));
        pages.forEach(p => p.classList.remove('active'));

        link.classList.add('active');
        document.getElementById(link.dataset.target).classList.add('active');

        if (link.dataset.target === 'progress-page') updateProgress();
    });
});

// Real-time Sync
onSnapshot(query(tasksCol, orderBy("dateAdded", "asc")), (snapshot) => {
    tasks = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    }));
    renderTasks();
});

// Task Logic with Hour Blocks
function renderTasks() {
    taskList.innerHTML = '';
    tasks.forEach((task) => {
        const div = document.createElement('div');
        div.className = 'task-item';

        // Generate blocks
        let blocksHtml = '';
        for (let i = 0; i < task.totalHours; i++) {
            blocksHtml += `<div class="block ${i < task.completedHours ? 'filled' : ''}" 
                            onclick="toggleBlock('${task.id}', ${i})"></div>`;
        }

        div.innerHTML = `
            <div class="task-content">
                <span class="task-text">${task.text}</span>
                <div class="hour-blocks">${blocksHtml}</div>
            </div>
            <div class="task-actions">
                <button class="icon-btn delete" onclick="deleteTask('${task.id}')"><i class="fas fa-trash-alt"></i></button>
            </div>
        `;
        taskList.appendChild(div);
    });
    updateProgress();
}

window.toggleBlock = async function (taskId, blockIndex) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    let newCompletedHours;
    if (blockIndex < task.completedHours) {
        newCompletedHours = blockIndex;
    } else {
        newCompletedHours = blockIndex + 1;
    }

    const taskRef = doc(db, "tasks", taskId);
    await updateDoc(taskRef, { completedHours: newCompletedHours });
};

window.deleteTask = async function (taskId) {
    const taskRef = doc(db, "tasks", taskId);
    await deleteDoc(taskRef);
};

addTaskBtn.addEventListener('click', async () => {
    const text = taskInput.value.trim();
    const hours = parseInt(hourInput.value) || 1;

    if (text) {
        await addDoc(tasksCol, {
            text,
            totalHours: hours,
            completedHours: 0,
            dateAdded: new Date().toISOString()
        });
        taskInput.value = '';
        hourInput.value = '';
    }
});

// Pomodoro Timer Logic
let timerInstance = null;
let timeLeft = 25 * 60;
let isWorking = true;

function updateTimerDisplay() {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function startTimer() {
    if (timerInstance) {
        clearInterval(timerInstance);
        timerInstance = null;
        startTimerBtn.textContent = 'Resume Flow';
        startTimerBtn.classList.remove('btn-pause');
    } else {
        startTimerBtn.textContent = 'Pause';
        startTimerBtn.classList.add('btn-pause');
        timerInstance = setInterval(() => {
            timeLeft--;
            updateTimerDisplay();
            if (timeLeft <= 0) {
                clearInterval(timerInstance);
                timerInstance = null;
                switchMode();
            }
        }, 1000);
    }
}

function switchMode() {
    isWorking = !isWorking;
    timeLeft = isWorking ? 25 * 60 : 5 * 60;
    timerStatus.textContent = isWorking ? 'Focus' : 'Break';
    updateTimerDisplay();
    alert(isWorking ? "Time to focus!" : "Take a well-deserved break!");
    startTimer();
}

startTimerBtn.addEventListener('click', startTimer);
resetTimerBtn.addEventListener('click', () => {
    clearInterval(timerInstance);
    timerInstance = null;
    isWorking = true;
    timeLeft = 25 * 60;
    timerStatus.textContent = 'Focus';
    startTimerBtn.textContent = 'Start Flow';
    updateTimerDisplay();
});

// Mentor Chat
const mentorResponses = [
    "Breathing in, breathing out. You have the power to stay focused.",
    "One block at a time. That's all you need to do.",
    "The Nordic way is simple: focus on what matters, let go of the rest.",
    "You're doing great. Don't let perfection be the enemy of progress.",
    "Starting is the victory. You've already won by being here."
];

function addChatMessage(text, isUser) {
    const div = document.createElement('div');
    div.className = `message-bubble ${isUser ? 'user' : 'mentor'}`;
    div.textContent = text;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

sendChatBtn.addEventListener('click', () => {
    const text = chatInput.value.trim();
    if (text) {
        addChatMessage(text, true);
        chatInput.value = '';
        setTimeout(() => {
            const resp = mentorResponses[Math.floor(Math.random() * mentorResponses.length)];
            addChatMessage(resp, false);
        }, 1000);
    }
});

// Progress Visualization
let myChart = null;

function updateProgress() {
    const totalCompletedHours = tasks.reduce((sum, task) => sum + task.completedHours, 0);
    const totalPendingHours = tasks.reduce((sum, task) => sum + (task.totalHours - task.completedHours), 0);

    document.getElementById('total-completed').textContent = tasks.filter(t => t.completedHours === t.totalHours).length;
    document.getElementById('total-hours').textContent = totalCompletedHours;

    if (!myChart) {
        const ctx = document.getElementById('progressChart').getContext('2d');
        myChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Hours Remaining', 'Hours Done'],
                datasets: [{
                    data: [totalPendingHours, totalCompletedHours],
                    backgroundColor: ['#E8E8E4', '#94A684'],
                    borderWidth: 0
                }]
            },
            options: {
                cutout: '80%',
                plugins: { legend: { display: false } }
            }
        });
    } else {
        myChart.data.datasets[0].data = [totalPendingHours, totalCompletedHours];
        myChart.update();
    }
}

// Init
renderTasks();
updateTimerDisplay();
