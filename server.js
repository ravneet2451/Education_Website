const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session storage
const sessions = {};

// Data file paths
const COURSES_FILE = path.join(__dirname, 'data', 'courses.json');
const ENROLLMENTS_FILE = path.join(__dirname, 'data', 'enrollments.json');
const USERS_FILE = path.join(__dirname, 'data', 'users.json');

// Encryption key
const ENCRYPTION_KEY = 'edulearn_secret_key_2024';

// Initialize data files
function initializeDataFiles() {
    // Initialize courses
    if (!fs.existsSync(COURSES_FILE)) {
        const initialCourses = [
            {
                id: 1,
                title: "Introduction to Web Development",
                description: "Learn the fundamentals of web development including HTML, CSS, and JavaScript. Perfect for beginners who want to start their journey in web development.",
                instructor: "John Smith",
                duration: "8 weeks",
                price: 99.99,
                level: "Beginner",
                image: "https://via.placeholder.com/300x200?text=Web+Dev",
                featured: true
            },
            {
                id: 2,
                title: "Python Programming Masterclass",
                description: "Master Python programming from scratch. Learn about data structures, algorithms, and build real-world projects.",
                instructor: "Sarah Johnson",
                duration: "12 weeks",
                price: 149.99,
                level: "Intermediate",
                image: "https://via.placeholder.com/300x200?text=Python",
                featured: true
            },
            {
                id: 3,
                title: "Data Science with R",
                description: "Dive into data science using R programming. Learn statistical analysis, data visualization, and machine learning basics.",
                instructor: "Michael Chen",
                duration: "10 weeks",
                price: 129.99,
                level: "Intermediate",
                image: "https://via.placeholder.com/300x200?text=Data+Science",
            },
            {
                id: 4,
                title: "Mobile App Development with React Native",
                description: "Build cross-platform mobile apps using React Native. Create iOS and Android applications with a single codebase.",
                instructor: "Emily Davis",
                duration: "14 weeks",
                price: 179.99,
                level: "Advanced",
                image: "https://via.placeholder.com/300x200?text=React+Native",
                featured: true
            },
            {
                id: 5,
                title: "Digital Marketing Fundamentals",
                description: "Learn the basics of digital marketing including SEO, social media marketing, and content marketing strategies.",
                instructor: "Alex Turner",
                duration: "6 weeks",
                price: 79.99,
                level: "Beginner",
                image: "https://via.placeholder.com/300x200?text=Marketing",
                featured: false
            },
            {
                id: 6,
                title: "Machine Learning A-Z",
                description: "Comprehensive machine learning course covering supervised and unsupervised learning, neural networks, and AI projects.",
                instructor: "Dr. Robert Williams",
                duration: "16 weeks",
                price: 199.99,
                level: "Advanced",
                image: "https://via.placeholder.com/300x200?text=ML+AI",
                featured: true
            }
        ];
        fs.writeFileSync(COURSES_FILE, JSON.stringify(initialCourses, null, 2));
    }

    if (!fs.existsSync(ENROLLMENTS_FILE)) {
        fs.writeFileSync(ENROLLMENTS_FILE, JSON.stringify([], null, 2));
    }
}

// Helper functions to read/write data
function readData(filePath) {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
}

function writeData(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Password encryption functions
function encryptPassword(password) {
    const iv = crypto.randomBytes(16);
    const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(password, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
}

function decryptPassword(encryptedPassword) {
    try {
        const parts = encryptedPassword.split(':');
        const iv = Buffer.from(parts[0], 'hex');
        const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        let decrypted = decipher.update(parts[1], 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    } catch (error) {
        return null;
    }
}

// Session management
function createSession(userId) {
    const sessionId = crypto.randomBytes(32).toString('hex');
    sessions[sessionId] = { userId, createdAt: Date.now() };
    return sessionId;
}

function getSession(sessionId) {
    return sessions[sessionId];
}

function destroySession(sessionId) {
    delete sessions[sessionId];
}

// Initialize users file
function initializeUsersFile() {
    if (!fs.existsSync(USERS_FILE)) {
        // Create default admin user
        const adminUser = {
            id: 1,
            name: 'Admin',
            email: 'admin@edulearn.com',
            password: encryptPassword('admin123'),
            role: 'admin',
            createdAt: new Date().toISOString()
        };
        fs.writeFileSync(USERS_FILE, JSON.stringify([adminUser], null, 2));
    }
}

initializeDataFiles();
initializeUsersFile();

// ==================== User Authentication API Routes ====================

// POST register new user
app.post('/api/auth/register', (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email and password are required' });
        }

        const users = readData(USERS_FILE);
        
        // Check if user already exists
        const existingUser = users.find(u => u.email === email);
        if (existingUser) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const newUser = {
            id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
            name,
            email,
            password: encryptPassword(password),
            role: role || 'student',
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        writeData(USERS_FILE, users);

        // Create session
        const sessionId = createSession(newUser.id);
        
        res.status(201).json({ 
            message: 'Registration successful',
            sessionId,
            user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role }
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to register user' });
    }
});

// POST login
app.post('/api/auth/login', (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const users = readData(USERS_FILE);
        const user = users.find(u => u.email === email);
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const decryptedPassword = decryptPassword(user.password);
        if (decryptedPassword !== password) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Create session
        const sessionId = createSession(user.id);
        
        res.json({ 
            message: 'Login successful',
            sessionId,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to login' });
    }
});

// POST logout
app.post('/api/auth/logout', (req, res) => {
    const sessionId = req.headers.authorization;
    if (sessionId) {
        destroySession(sessionId);
    }
    res.json({ message: 'Logged out successfully' });
});

// GET current user
app.get('/api/auth/me', (req, res) => {
    const sessionId = req.headers.authorization;
    if (!sessionId) {
        return res.status(401).json({ error: 'Not authenticated' });
    }

    const session = getSession(sessionId);
    if (!session) {
        return res.status(401).json({ error: 'Session expired' });
    }

    try {
        const users = readData(USERS_FILE);
        const user = users.find(u => u.id === session.userId);
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ 
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to get user' });
    }
});

// ==================== AI Chatbot API ====================

// AI responses database
const aiResponses = {
    'hello': ['Hello! How can I help you today?', 'Hi there! What questions do you have about our courses?', 'Hello! Welcome to EduLearn. How can I assist you?'],
    'hi': ['Hello! How can I help you today?', 'Hi there! What questions do you have about our courses?', 'Hello! Welcome to EduLearn. How can I assist you?'],
    'hey': ['Hello! How can I help you today?', 'Hi there! What questions do you have about our courses?', 'Hello! Welcome to EduLearn. How can I assist you?'],
    'courses': ['We offer a variety of courses including Web Development, Python, Data Science, Mobile Development, Digital Marketing, and Machine Learning. You can browse all courses on our Courses page!'],
    'course': ['We offer a variety of courses including Web Development, Python, Data Science, Mobile Development, Digital Marketing, and Machine Learning. You can browse all courses on our Courses page!'],
    'pricing': ['Our course prices range from $79.99 to $199.99. Each course has different pricing based on duration and complexity. Visit our Courses page for detailed pricing!'],
    'price': ['Our course prices range from $79.99 to $199.99. Each course has different pricing based on duration and complexity. Visit our Courses page for detailed pricing!'],
    'cost': ['Our course prices range from $79.99 to $199.99. Each course has different pricing based on duration and complexity. Visit our Courses page for detailed pricing!'],
    'enroll': ['To enroll in a course, simply click the "Enroll" button on any course detail page. You\'ll need to create an account first. Registration is free!'],
    'enrollment': ['To enroll in a course, simply click the "Enroll" button on any course detail page. You\'ll need to create an account first. Registration is free!'],
    'register': ['You can register by clicking the "Register" button in the navigation. Fill in your name, email, and password to create an account. It\'s free!'],
    'registration': ['You can register by clicking the "Register" button in the navigation. Fill in your name, email, and password to create an account. It\'s free!'],
    'login': ['You can login by clicking the "Login" button in the navigation. Enter your email and password to access your account.'],
    'password': ['If you forgot your password, please contact our support team. You can also register a new account.'],
    'forgot': ['If you forgot your password, please contact our support team. You can also register a new account.'],
    'certificate': ['Yes! Upon completion of any course, you will receive a certificate that you can add to your resume and LinkedIn profile.'],
    'certificates': ['Yes! Upon completion of any course, you will receive a certificate that you can add to your resume and LinkedIn profile.'],
    'duration': ['Course durations vary from 6 to 16 weeks depending on the complexity. Each course page shows the estimated duration.'],
    'time': ['Course durations vary from 6 to 16 weeks depending on the complexity. Each course page shows the estimated duration.'],
    'instructor': ['Our courses are taught by industry experts with years of experience. You can see the instructor details on each course page.'],
    'instructors': ['Our courses are taught by industry experts with years of experience. You can see the instructor details on each course page.'],
    'teacher': ['Our courses are taught by industry experts with years of experience. You can see the instructor details on each course page.'],
    'level': ['We offer courses for all levels: Beginner, Intermediate, and Advanced. You can filter courses by level on our Courses page.'],
    'beginner': ['We have several courses suitable for beginners, including Introduction to Web Development and Digital Marketing Fundamentals.'],
    'learn': ['You can learn at your own pace! Our courses include video lessons, quizzes, and practical projects. Start learning today!'],
    'online': ['Yes! All our courses are online and accessible 24/7. You can learn from anywhere with an internet connection.'],
    'support': ['We offer email support and have a community forum where you can ask questions. Our instructors also hold regular live Q&A sessions.'],
    'help': ['I\'m here to help! You can ask me about courses, pricing, enrollment, or any other questions. What would you like to know?'],
    'contact': ['You can contact us through the contact form on our website or email us at support@edulearn.com. We typically respond within 24 hours.'],
    'refund': ['We offer a 30-day money-back guarantee for all our courses. If you\'re not satisfied, contact us for a full refund.'],
    'refunds': ['We offer a 30-day money-back guarantee for all our courses. If you\'re not satisfied, contact us for a full refund.'],
    'thank': ['You\'re welcome! Is there anything else I can help you with?'],
    'thanks': ['You\'re welcome! Is there anything else I can help you with?'],
    'bye': ['Goodbye! Thank you for visiting EduLearn. Feel free to come back if you have more questions!'],
    'goodbye': ['Goodbye! Thank you for visiting EduLearn. Feel free to come back if you have more questions!']
};

// Default responses
const defaultResponses = [
    'I\'m not sure I understand. Could you rephrase your question?',
    'That\'s an interesting question! Let me point you to our Courses page where you can explore all available options.',
    'I\'m here to help with course-related questions. What would you like to know about our programs?',
    'For more detailed information, please visit our Courses page or contact our support team.'
];

// POST AI chatbot message
app.post('/api/ai/chat', (req, res) => {
    try {
        const { message } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        const lowerMessage = message.toLowerCase();
        let response = null;
        
        // Find matching keyword
        for (const [keyword, responses] of Object.entries(aiResponses)) {
            if (lowerMessage.includes(keyword)) {
                response = responses[Math.floor(Math.random() * responses.length)];
                break;
            }
        }

        // If no keyword match, use default response
        if (!response) {
            response = defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
        }

        res.json({ response });
    } catch (error) {
        res.status(500).json({ error: 'Failed to get AI response' });
    }
});

// ==================== API Routes ====================

// GET all courses
app.get('/api/courses', (req, res) => {
    try {
        const courses = readData(COURSES_FILE);
        res.json(courses);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read courses' });
    }
});

// GET featured courses
app.get('/api/courses/featured', (req, res) => {
    try {
        const courses = readData(COURSES_FILE);
        const featured = courses.filter(course => course.featured);
        res.json(featured);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read featured courses' });
    }
});

// GET single course
app.get('/api/courses/:id', (req, res) => {
    try {
        const courses = readData(COURSES_FILE);
        const course = courses.find(c => c.id === parseInt(req.params.id));
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }
        res.json(course);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read course' });
    }
});

// POST new course
app.post('/api/courses', (req, res) => {
    try {
        const courses = readData(COURSES_FILE);
        const newCourse = {
            id: courses.length > 0 ? Math.max(...courses.map(c => c.id)) + 1 : 1,
            ...req.body,
            featured: req.body.featured || false
        };
        courses.push(newCourse);
        writeData(COURSES_FILE, courses);
        res.status(201).json(newCourse);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create course' });
    }
});

// PUT update course
app.put('/api/courses/:id', (req, res) => {
    try {
        const courses = readData(COURSES_FILE);
        const index = courses.findIndex(c => c.id === parseInt(req.params.id));
        if (index === -1) {
            return res.status(404).json({ error: 'Course not found' });
        }
        courses[index] = { ...courses[index], ...req.body };
        writeData(COURSES_FILE, courses);
        res.json(courses[index]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update course' });
    }
});

// DELETE course
app.delete('/api/courses/:id', (req, res) => {
    try {
        const courses = readData(COURSES_FILE);
        const filteredCourses = courses.filter(c => c.id !== parseInt(req.params.id));
        if (courses.length === filteredCourses.length) {
            return res.status(404).json({ error: 'Course not found' });
        }
        writeData(COURSES_FILE, filteredCourses);
        res.json({ message: 'Course deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete course' });
    }
});

// GET all enrollments
app.get('/api/enrollments', (req, res) => {
    try {
        const enrollments = readData(ENROLLMENTS_FILE);
        res.json(enrollments);
    } catch (error) {
        res.status(500).json({ error: 'Failed to read enrollments' });
    }
});

// POST new enrollment
app.post('/api/enrollments', (req, res) => {
    try {
        const enrollments = readData(ENROLLMENTS_FILE);
        const newEnrollment = {
            id: enrollments.length > 0 ? Math.max(...enrollments.map(e => e.id)) + 1 : 1,
            ...req.body,
            enrollmentDate: new Date().toISOString().split('T')[0]
        };
        enrollments.push(newEnrollment);
        writeData(ENROLLMENTS_FILE, enrollments);
        res.status(201).json(newEnrollment);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create enrollment' });
    }
});

// Serve HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/courses', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'courses.html'));
});

app.get('/course-detail', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'course-detail.html'));
});

app.get('/enroll', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'enroll.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/profile', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`EduLearn server running at http://localhost:${PORT}`);
    console.log(`Open your browser to view the education website`);
});
