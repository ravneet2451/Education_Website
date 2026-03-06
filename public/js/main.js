// ==================== API Base URL ====================
const API_URL = '/api';

// ==================== Helper Functions ====================

// Fetch data from API
async function fetchAPI(endpoint) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

// Post data to API
async function postAPI(endpoint, data) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

// Put data to API
async function putAPI(endpoint, data) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

// Delete data from API
async function deleteAPI(endpoint) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

// Create course card HTML
function createCourseCard(course) {
    return `
        <div class="course-card">
            <img src="${course.image || 'https://via.placeholder.com/300x200?text=Course'}" alt="${course.title}">
            <div class="course-info">
                <span class="level-badge ${course.level.toLowerCase()}">${course.level}</span>
                <h3>${course.title}</h3>
                <div class="course-meta">
                    <span>👤 ${course.instructor}</span>
                    <span>⏱️ ${course.duration}</span>
                </div>
                <p class="course-description">${course.description}</p>
                <div class="course-footer">
                    <span class="course-price">$${course.price}</span>
                    <div>
                        <a href="/course-detail.html?id=${course.id}" class="btn btn-secondary">View Details</a>
                        <a href="/enroll.html?courseId=${course.id}" class="btn btn-primary">Enroll</a>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ==================== Home Page Functions ====================

// Load featured courses
async function loadFeaturedCourses() {
    const container = document.getElementById('featured-courses-grid');
    if (!container) return;

    try {
        const courses = await fetchAPI('/courses/featured');
        
        if (!courses || courses.length === 0) {
            container.innerHTML = '<p>No featured courses available.</p>';
            return;
        }

        container.innerHTML = courses.map(course => createCourseCard(course)).join('');
    } catch (error) {
        container.innerHTML = '<p>Error loading courses. Please try again later.</p>';
    }
}

// ==================== Courses Page Functions ====================

// Load all courses
let allCourses = [];

async function loadAllCourses() {
    const container = document.getElementById('courses-grid');
    if (!container) return;

    try {
        allCourses = await fetchAPI('/courses');
        
        if (!allCourses || allCourses.length === 0) {
            container.innerHTML = '<p>No courses available.</p>';
            return;
        }

        displayCourses(allCourses);
    } catch (error) {
        container.innerHTML = '<p>Error loading courses. Please try again later.</p>';
    }
}

// Display courses in grid
function displayCourses(courses) {
    const container = document.getElementById('courses-grid');
    if (!container) return;

    if (courses.length === 0) {
        container.innerHTML = '<p>No courses match your criteria.</p>';
        return;
    }

    container.innerHTML = courses.map(course => createCourseCard(course)).join('');
}

// Filter courses
function filterCourses() {
    const levelFilter = document.getElementById('level-filter').value;
    const searchInput = document.getElementById('search-input').value.toLowerCase();

    const filtered = allCourses.filter(course => {
        const matchesLevel = !levelFilter || course.level === levelFilter;
        const matchesSearch = !searchInput || 
            course.title.toLowerCase().includes(searchInput) ||
            course.description.toLowerCase().includes(searchInput) ||
            course.instructor.toLowerCase().includes(searchInput);
        
        return matchesLevel && matchesSearch;
    });

    displayCourses(filtered);
}

// ==================== Course Detail Page Functions ====================

// Load course detail
async function loadCourseDetail(courseId) {
    const container = document.getElementById('course-content');
    if (!container) return;

    try {
        const course = await fetchAPI(`/courses/${courseId}`);
        
        if (!course) {
            container.innerHTML = '<p>Course not found. <a href="/courses">Browse courses</a></p>';
            return;
        }

        container.innerHTML = `
            <div class="course-detail-header">
                <span class="level-badge ${course.level.toLowerCase()}">${course.level}</span>
                <h1>${course.title}</h1>
                <div class="course-detail-meta">
                    <span>👤 Instructor: ${course.instructor}</span>
                    <span>⏱️ Duration: ${course.duration}</span>
                    <span>📊 Level: ${course.level}</span>
                </div>
            </div>
            <img src="${course.image || 'https://via.placeholder.com/900x400?text=Course'}" alt="${course.title}" class="course-detail-image">
            <div class="course-detail-content">
                <h2>About This Course</h2>
                <p>${course.description}</p>
                <div class="enroll-box">
                    <h3>Ready to Enroll?</h3>
                    <p class="course-price" style="font-size: 32px; margin-bottom: 20px;">$${course.price}</p>
                    <a href="/enroll.html?courseId=${course.id}" class="btn btn-primary">Enroll Now</a>
                    <a href="/courses" class="btn btn-secondary" style="margin-left: 10px;">Browse More Courses</a>
                </div>
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p>Error loading course details. Please try again later.</p>';
    }
}

// ==================== Enrollment Page Functions ====================

// Load enrollment form
async function loadEnrollmentForm(courseId) {
    const container = document.getElementById('enroll-form-container');
    if (!container) return;

    try {
        const courses = await fetchAPI('/courses');
        
        if (!courses || courses.length === 0) {
            container.innerHTML = '<p>No courses available for enrollment.</p>';
            return;
        }

        let selectedCourse = null;
        if (courseId) {
            selectedCourse = courses.find(c => c.id === parseInt(courseId));
        }

        const courseOptions = courses.map(course => 
            `<option value="${course.id}" ${selectedCourse && course.id === selectedCourse.id ? 'selected' : ''}>
                ${course.title} - $${course.price}
            </option>`
        ).join('');

        container.innerHTML = `
            <form id="enrollment-form" class="enroll-form">
                <div class="form-group">
                    <label for="student-name">Full Name:</label>
                    <input type="text" id="student-name" name="studentName" required>
                </div>
                <div class="form-group">
                    <label for="student-email">Email Address:</label>
                    <input type="email" id="student-email" name="studentEmail" required>
                </div>
                <div class="form-group">
                    <label for="student-phone">Phone Number:</label>
                    <input type="tel" id="student-phone" name="studentPhone" required>
                </div>
                <div class="form-group">
                    <label for="course-select">Select Course:</label>
                    <select id="course-select" name="courseId" required>
                        <option value="">-- Select a Course --</option>
                        ${courseOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label for="comments">Additional Comments (Optional):</label>
                    <textarea id="comments" name="comments" rows="3"></textarea>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Submit Enrollment</button>
                    <a href="/courses" class="btn btn-secondary">Cancel</a>
                </div>
            </form>
        `;

        // Add form submission handler
        document.getElementById('enrollment-form').addEventListener('submit', handleEnrollment);
    } catch (error) {
        container.innerHTML = '<p>Error loading enrollment form. Please try again later.</p>';
    }
}

// Handle enrollment form submission
async function handleEnrollment(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const enrollmentData = {
        studentName: formData.get('studentName'),
        studentEmail: formData.get('studentEmail'),
        studentPhone: formData.get('studentPhone'),
        courseId: parseInt(formData.get('courseId')),
        comments: formData.get('comments')
    };

    const result = await postAPI('/enrollments', enrollmentData);

    if (result) {
        form.style.display = 'none';
        document.getElementById('success-message').style.display = 'block';
    } else {
        alert('Enrollment failed. Please try again.');
    }
}

// ==================== Admin Page Functions ====================

// Initialize admin functionality
async function initAdmin() {
    // Load courses and enrollments
    await loadAdminCourses();
    await loadAdminEnrollments();

    // Setup tab functionality
    setupAdminTabs();

    // Setup add course button
    document.getElementById('add-course-btn').addEventListener('click', showAddCourseForm);
    
    // Setup cancel button
    document.getElementById('cancel-btn').addEventListener('click', hideCourseForm);

    // Setup form submission
    document.getElementById('course-form').addEventListener('submit', handleCourseFormSubmit);
}

// Setup admin tabs
function setupAdminTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            // Add active class to clicked
            btn.classList.add('active');
            document.getElementById(`${btn.dataset.tab}-tab`).classList.add('active');
        });
    });
}

// Load admin courses
async function loadAdminCourses() {
    const container = document.getElementById('courses-list');
    if (!container) return;

    try {
        const courses = await fetchAPI('/courses');
        
        if (!courses || courses.length === 0) {
            container.innerHTML = '<p>No courses available.</p>';
            return;
        }

        container.innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Title</th>
                        <th>Instructor</th>
                        <th>Level</th>
                        <th>Price</th>
                        <th>Featured</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${courses.map(course => `
                        <tr>
                            <td>${course.id}</td>
                            <td>${course.title}</td>
                            <td>${course.instructor}</td>
                            <td>${course.level}</td>
                            <td>$${course.price}</td>
                            <td>${course.featured ? '⭐ Yes' : 'No'}</td>
                            <td class="action-btns">
                                <button class="edit-btn" onclick="editCourse(${course.id})">Edit</button>
                                <button class="delete-btn" onclick="deleteCourse(${course.id})">Delete</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        container.innerHTML = '<p>Error loading courses.</p>';
    }
}

// Load admin enrollments
async function loadAdminEnrollments() {
    const container = document.getElementById('enrollments-list');
    if (!container) return;

    try {
        const enrollments = await fetchAPI('/enrollments');
        const courses = await fetchAPI('/courses');
        
        if (!enrollments || enrollments.length === 0) {
            container.innerHTML = '<p>No enrollments yet.</p>';
            return;
        }

        container.innerHTML = `
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Student Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Course</th>
                        <th>Enrollment Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${enrollments.map(enrollment => {
                        const course = courses.find(c => c.id === enrollment.courseId);
                        return `
                            <tr>
                                <td>${enrollment.id}</td>
                                <td>${enrollment.studentName}</td>
                                <td>${enrollment.studentEmail}</td>
                                <td>${enrollment.studentPhone}</td>
                                <td>${course ? course.title : 'Unknown'}</td>
                                <td>${enrollment.enrollmentDate}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        container.innerHTML = '<p>Error loading enrollments.</p>';
    }
}

// Show add course form
function showAddCourseForm() {
    document.getElementById('form-title').textContent = 'Add New Course';
    document.getElementById('course-form').reset();
    document.getElementById('course-id').value = '';
    document.getElementById('course-form-container').style.display = 'block';
}

// Hide course form
function hideCourseForm() {
    document.getElementById('course-form-container').style.display = 'none';
    document.getElementById('course-form').reset();
}

// Edit course
async function editCourse(courseId) {
    const course = await fetchAPI(`/courses/${courseId}`);
    
    if (!course) {
        alert('Course not found');
        return;
    }

    document.getElementById('form-title').textContent = 'Edit Course';
    document.getElementById('course-id').value = course.id;
    document.getElementById('course-title').value = course.title;
    document.getElementById('course-description').value = course.description;
    document.getElementById('course-instructor').value = course.instructor;
    document.getElementById('course-duration').value = course.duration;
    document.getElementById('course-price').value = course.price;
    document.getElementById('course-level').value = course.level;
    document.getElementById('course-image').value = course.image || '';
    document.getElementById('course-featured').checked = course.featured || false;

    document.getElementById('course-form-container').style.display = 'block';
}

// Delete course
async function deleteCourse(courseId) {
    if (!confirm('Are you sure you want to delete this course?')) {
        return;
    }

    const result = await deleteAPI(`/courses/${courseId}`);
    
    if (result) {
        await loadAdminCourses();
        alert('Course deleted successfully');
    } else {
        alert('Failed to delete course');
    }
}

// Handle course form submit
async function handleCourseFormSubmit(event) {
    event.preventDefault();

    const courseId = document.getElementById('course-id').value;
    
    const courseData = {
        title: document.getElementById('course-title').value,
        description: document.getElementById('course-description').value,
        instructor: document.getElementById('course-instructor').value,
        duration: document.getElementById('course-duration').value,
        price: parseFloat(document.getElementById('course-price').value),
        level: document.getElementById('course-level').value,
        image: document.getElementById('course-image').value,
        featured: document.getElementById('course-featured').checked
    };

    let result;
    if (courseId) {
        // Update existing course
        result = await putAPI(`/courses/${courseId}`, courseData);
    } else {
        // Create new course
        result = await postAPI('/courses', courseData);
    }

    if (result) {
        hideCourseForm();
        await loadAdminCourses();
        alert(courseId ? 'Course updated successfully' : 'Course created successfully');
    } else {
        alert('Failed to save course');
    }
}

// Make functions globally available
window.editCourse = editCourse;
window.deleteCourse = deleteCourse;
