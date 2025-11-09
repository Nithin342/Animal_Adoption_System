let currentFilter = 'all';
let favorites = [];
let adoptionSubmissions = [];
let currentUser = null;
let currentUserType = null;
let users = [
    { email: 'adopter@example.com', password: 'adopter123', type: 'adopter', name: 'Adopter User' },
    { email: 'uploader@example.com', password: 'uploader123', type: 'uploader', name: 'Animal Uploader' }
];

function initStorage() {
    try {
        if (typeof(Storage) !== "undefined") {
            const savedFavorites = localStorage.getItem('favorites');
            const savedSubmissions = localStorage.getItem('adoptionSubmissions');
            const savedUser = localStorage.getItem('currentUser');
            const savedUsers = localStorage.getItem('users');
            
            favorites = savedFavorites ? JSON.parse(savedFavorites) : [];
            adoptionSubmissions = savedSubmissions ? JSON.parse(savedSubmissions) : [];
            currentUser = savedUser ? JSON.parse(savedUser) : null;
            users = savedUsers ? JSON.parse(savedUsers) : users;
            
            if (!localStorage.getItem('users')) {
                localStorage.setItem('users', JSON.stringify(users));
            }
        } else {
            console.warn('localStorage is not supported in this browser');
        }
    } catch (e) {
        console.error('Error initializing storage:', e);
    }
}

initStorage();

function startApp() {
    if (typeof animalsData === 'undefined') {
        console.error('Error: animalsData is not defined. Please ensure data.js is loaded before script.js');
        setTimeout(function() {
            if (typeof animalsData === 'undefined') {
                alert('Error: Could not load animal data. Please check:\n1. All files are in the same folder\n2. File names are correct\n3. Check browser console (F12) for errors');
            } else {
                initializeApp();
            }
        }, 100);
    } else {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initializeApp);
        } else {
            initializeApp();
        }
    }
}

startApp();

function initializeApp() {
    loadAnimalsData();
    checkAuthStatus();
    if (!currentUser) {
        showLoginRequired();
    } else {
        renderAnimals();
        setupEventListeners();
        if (currentUserType !== 'adopter') {
            updateFavoritesDisplay();
        }
        checkActiveSection();
    }
    setupLoginForm();
    setupAddAnimalForm();
}

function showLoginRequired() {
    const grid = document.getElementById('animalGrid');
    if (grid) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                <h2 style="margin-bottom: 1rem;">Please Login to View Animals</h2>
                <p style="margin-bottom: 2rem; opacity: 0.8;">You need to be logged in to browse and adopt animals.</p>
                <button class="btn-primary" onclick="openLoginModal()">Login Now</button>
            </div>
        `;
    }
}

function setupEventListeners() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            currentFilter = this.dataset.filter;
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            renderAnimals();
        });
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            renderAnimals();
        });
    }

    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = this.getAttribute('href');
            navigateToSection(target);
        });
    });

    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const nav = document.querySelector('.nav');
    if (mobileMenuToggle && nav) {
        mobileMenuToggle.addEventListener('click', function() {
            nav.classList.toggle('active');
        });
    }

    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) {
                modal.style.display = 'none';
            }
        });
    });

    window.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });

    const adoptionForm = document.getElementById('adoptionForm');
    if (adoptionForm) {
        adoptionForm.addEventListener('submit', handleFormSubmit);
    }

    document.querySelectorAll('.login-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.login-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            currentUserType = this.dataset.tab;
            updateLoginHint();
        });
    });
}

function loadAnimalsData() {
    try {
        if (typeof animalsData === 'undefined') {
            console.error('animalsData is not defined. Make sure data.js is loaded before script.js');
            return;
        }
        if (typeof(Storage) !== "undefined") {
            const savedData = localStorage.getItem('animalsData');
            if (savedData) {
                try {
                    const parsed = JSON.parse(savedData);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        while(animalsData.length > 0) {
                            animalsData.pop();
                        }
                        for (let i = 0; i < parsed.length; i++) {
                            animalsData.push(parsed[i]);
                        }
                    }
                } catch (e) {
                    console.error('Error loading saved animals data:', e);
                }
            }
        }
    } catch (e) {
        console.error('Error accessing localStorage:', e);
    }
}

function renderAnimals() {
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
    const grid = document.getElementById('animalGrid');
    const noResults = document.getElementById('noResults');

    if (!grid) return;

    let filteredAnimals = animalsData.filter(animal => {
        const matchesFilter = currentFilter === 'all' || animal.type === currentFilter;
        const matchesSearch = !searchTerm || 
            animal.name.toLowerCase().includes(searchTerm) ||
            animal.breed.toLowerCase().includes(searchTerm);
        return matchesFilter && matchesSearch;
    });

    grid.innerHTML = '';

    if (filteredAnimals.length === 0) {
        if (noResults) noResults.style.display = 'block';
        return;
    } else {
        if (noResults) noResults.style.display = 'none';
    }

    filteredAnimals.forEach(animal => {
        const card = createAnimalCard(animal);
        grid.appendChild(card);
    });
}

function createAnimalCard(animal) {
    const card = document.createElement('div');
    card.className = 'animal-card';
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `View details for ${animal.name}`);

    const showFavorites = currentUserType !== 'adopter';
    const isFavorite = favorites.includes(animal.id);
    const favoriteButton = showFavorites ? `
        <button class="favorite-btn ${isFavorite ? 'active' : ''}" 
                onclick="toggleFavorite(${animal.id}, event)" 
                aria-label="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}">
            ${isFavorite ? '❤️ Favorited' : '🤍 Favorite'}
        </button>
    ` : '';

    card.innerHTML = `
        <img src="${animal.image}" alt="${animal.name} - ${animal.breed}" class="animal-card-image" loading="lazy">
        <div class="animal-card-content">
            <h3 class="animal-card-name">${animal.name}</h3>
            <div class="animal-card-info">
                <p><strong>Breed:</strong> ${animal.breed}</p>
                <p><strong>Age:</strong> ${animal.age}</p>
                <p class="vaccination-status ${animal.vaccinated ? 'vaccinated' : 'not-vaccinated'}">
                    ${animal.vaccinated ? '✅ Vaccinated' : '❌ Not Vaccinated'}
                </p>
            </div>
            ${showFavorites ? `<div class="animal-card-actions">${favoriteButton}</div>` : ''}
        </div>
    `;

    card.addEventListener('click', function(e) {
        if (!e.target.classList.contains('favorite-btn')) {
            openAnimalModal(animal);
        }
    });

    card.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openAnimalModal(animal);
        }
    });

    return card;
}

function toggleFavorite(animalId, event) {
    if (event) {
        event.stopPropagation();
    }

    const index = favorites.indexOf(animalId);
    if (index > -1) {
        favorites.splice(index, 1);
    } else {
        favorites.push(animalId);
    }

    try {
        if (typeof(Storage) !== "undefined") {
            localStorage.setItem('favorites', JSON.stringify(favorites));
        }
    } catch (e) {
        console.error('Error saving favorites:', e);
    }
    
    renderAnimals();
    updateFavoritesDisplay();
}

function updateFavoritesDisplay() {
    const favoritesGrid = document.getElementById('favoritesGrid');
    const noFavorites = document.getElementById('noFavorites');

    if (!favoritesGrid) return;

    favoritesGrid.innerHTML = '';

    if (favorites.length === 0) {
        if (noFavorites) noFavorites.style.display = 'block';
        return;
    } else {
        if (noFavorites) noFavorites.style.display = 'none';
    }

    const favoriteAnimals = animalsData.filter(animal => favorites.includes(animal.id));
    favoriteAnimals.forEach(animal => {
        const card = createAnimalCard(animal);
        favoritesGrid.appendChild(card);
    });
}

function openAnimalModal(animal) {
    if (!currentUser) {
        alert('Please login to view animal details.');
        openLoginModal();
        return;
    }

    const modal = document.getElementById('animalModal');
    const modalBody = document.getElementById('modalBody');

    if (!modal || !modalBody) return;

    const uploaderName = animal.uploaderName || 'Not provided';
    const uploaderEmail = animal.uploaderEmail || 'Not provided';
    const uploaderPhone = animal.uploaderPhone || 'Not provided';

    const adoptButton = currentUserType === 'adopter' ? `
        <button class="btn-primary" onclick="scrollToForm('${animal.name}')" style="margin-top: 1rem;">
            Adopt Now
        </button>
    ` : '';

    modalBody.innerHTML = `
        <img src="${animal.image}" alt="${animal.name}" class="modal-image">
        <div class="modal-info">
            <h3>${animal.name}</h3>
            <p><strong>Breed:</strong> ${animal.breed}</p>
            <p><strong>Age:</strong> ${animal.age}</p>
            <p><strong>Type:</strong> ${animal.type.charAt(0).toUpperCase() + animal.type.slice(1)}</p>
            <p class="vaccination-status ${animal.vaccinated ? 'vaccinated' : 'not-vaccinated'}">
                <strong>Vaccination Status:</strong> ${animal.vaccinated ? '✅ Vaccinated' : '❌ Not Vaccinated'}
            </p>
            <p><strong>Description:</strong></p>
            <p>${animal.description}</p>
            <p><strong>Location:</strong> ${animal.location}</p>
            <div style="margin-top: 1.5rem; padding: 1rem; background-color: var(--color-beige); border-radius: 10px;">
                <h4 style="margin-bottom: 0.8rem; color: var(--color-dark);">Contact Uploader:</h4>
                <p><strong>Name:</strong> ${uploaderName}</p>
                <p><strong>Email:</strong> <a href="mailto:${uploaderEmail}" style="color: var(--color-orange);">${uploaderEmail}</a></p>
                <p><strong>Phone:</strong> <a href="tel:${uploaderPhone}" style="color: var(--color-orange);">${uploaderPhone}</a></p>
            </div>
            ${adoptButton}
        </div>
    `;

    modal.style.display = 'block';
}

function scrollToForm(petName) {
    const modal = document.getElementById('animalModal');
    if (modal) {
        modal.style.display = 'none';
    }

    const form = document.getElementById('contact');
    const petNameInput = document.getElementById('petName');
    
    if (form) {
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    
    if (petNameInput) {
        petNameInput.value = petName;
        setTimeout(() => {
            petNameInput.focus();
        }, 500);
    }
}

function handleFormSubmit(e) {
    e.preventDefault();

    const formData = {
        fullName: document.getElementById('fullName').value,
        email: document.getElementById('email').value,
        contact: document.getElementById('contact').value,
        petName: document.getElementById('petName').value,
        message: document.getElementById('message').value,
        timestamp: new Date().toISOString()
    };

    adoptionSubmissions.push(formData);
    try {
        if (typeof(Storage) !== "undefined") {
            localStorage.setItem('adoptionSubmissions', JSON.stringify(adoptionSubmissions));
        }
    } catch (e) {
        console.error('Error saving submission:', e);
    }

    showThankYouModal();

    document.getElementById('adoptionForm').reset();
}

function showThankYouModal() {
    const modal = document.getElementById('thankYouModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeThankYouModal() {
    const modal = document.getElementById('thankYouModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function checkActiveSection() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    window.addEventListener('scroll', function() {
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (window.pageYOffset >= sectionTop - 200) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });
}

function checkAuthStatus() {
    if (currentUser) {
        currentUserType = currentUser.type;
        updateNavigation();
        if (currentUserType === 'uploader') {
            loadDashboard();
        }
    } else {
        updateNavigation();
    }
}

function updateNavigation() {
    const loginLink = document.getElementById('loginLink');
    const logoutLink = document.getElementById('logoutLink');
    const dashboardLink = document.getElementById('dashboardLink');
    const uploadPetLink = document.getElementById('uploadPetLink');
    const favoritesLink = document.querySelector('.nav-link[href="#favorites"]');
    const contactLink = document.querySelector('.nav-link[href="#contact"]');

    if (currentUser) {
        if (loginLink) loginLink.style.display = 'none';
        if (logoutLink) logoutLink.style.display = 'block';
        if (currentUserType === 'uploader') {
            if (dashboardLink) dashboardLink.style.display = 'block';
            if (uploadPetLink) uploadPetLink.style.display = 'block';
            if (favoritesLink) favoritesLink.parentElement.style.display = 'none';
            if (contactLink) contactLink.parentElement.style.display = 'none';
        } else {
            if (dashboardLink) dashboardLink.style.display = 'none';
            if (uploadPetLink) uploadPetLink.style.display = 'none';
            if (favoritesLink) favoritesLink.parentElement.style.display = 'none';
            if (contactLink) contactLink.parentElement.style.display = 'block';
        }
    } else {
        if (loginLink) loginLink.style.display = 'block';
        if (logoutLink) logoutLink.style.display = 'none';
        if (dashboardLink) dashboardLink.style.display = 'none';
        if (uploadPetLink) uploadPetLink.style.display = 'none';
        if (favoritesLink) favoritesLink.parentElement.style.display = 'none';
        if (contactLink) contactLink.parentElement.style.display = 'block';
    }
}

function openLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.style.display = 'block';
        currentUserType = 'adopter';
        document.querySelectorAll('.login-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('.login-tab[data-tab="adopter"]').classList.add('active');
        updateLoginHint();
    }
}

function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('loginForm').reset();
        document.getElementById('loginHint').textContent = '';
    }
}

function updateLoginHint() {
    const hint = document.getElementById('loginHint');
    if (!hint) return;

    if (currentUserType === 'adopter') {
        hint.innerHTML = '<strong>Demo Credentials:</strong><br>Email: adopter@example.com<br>Password: adopter123';
    } else {
        hint.innerHTML = '<strong>Demo Credentials:</strong><br>Email: uploader@example.com<br>Password: uploader123';
    }
}

function setupLoginForm() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin();
        });
    }
}

function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const rememberMe = document.getElementById('rememberMe').checked;

    const user = users.find(u => u.email === email && u.password === password);

    if (user && user.type === currentUserType) {
        currentUser = {
            email: user.email,
            name: user.name,
            type: user.type
        };
        try {
            if (typeof(Storage) !== "undefined") {
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
            }
        } catch (e) {
            console.error('Error saving user:', e);
        }
        closeLoginModal();
        checkAuthStatus();
        renderAnimals();
        
        if (currentUserType === 'uploader') {
            const uploadOption = confirm(`Welcome back, ${user.name}!\n\nWould you like to upload a new pet now?`);
            if (uploadOption) {
                setTimeout(() => {
                    openAddAnimalModal();
                }, 300);
            }
        } else {
            alert(`Welcome back, ${user.name}!`);
        }
    } else {
        alert('Invalid email or password. Please check your credentials.');
    }
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        currentUser = null;
        currentUserType = null;
        try {
            if (typeof(Storage) !== "undefined") {
                localStorage.removeItem('currentUser');
            }
        } catch (e) {
            console.error('Error removing user:', e);
        }
        updateNavigation();
        const dashboard = document.getElementById('dashboard');
        if (dashboard) dashboard.style.display = 'none';
        navigateToSection('#home');
        alert('You have been logged out successfully.');
    }
}

function loadDashboard() {
    const dashboard = document.getElementById('dashboard');
    if (!dashboard || currentUserType !== 'uploader') return;

    const dashboardGrid = document.getElementById('dashboardAnimals');
    if (!dashboardGrid) return;

    dashboardGrid.innerHTML = '';
    animalsData.forEach(animal => {
        const card = createDashboardAnimalCard(animal);
        dashboardGrid.appendChild(card);
    });
}

function createDashboardAnimalCard(animal) {
    const card = document.createElement('div');
    card.className = 'animal-card dashboard-animal-card';
    
    card.innerHTML = `
        <img src="${animal.image}" alt="${animal.name}" class="animal-card-image">
        <div class="animal-card-content">
            <h3 class="animal-card-name">${animal.name}</h3>
            <div class="animal-card-info">
                <p><strong>Breed:</strong> ${animal.breed}</p>
                <p><strong>Age:</strong> ${animal.age}</p>
                <p><strong>Type:</strong> ${animal.type}</p>
                <p class="vaccination-status ${animal.vaccinated ? 'vaccinated' : 'not-vaccinated'}">
                    ${animal.vaccinated ? '✅ Vaccinated' : '❌ Not Vaccinated'}
                </p>
            </div>
            <div class="dashboard-animal-actions">
                <button class="btn-edit" onclick="editAnimal(${animal.id})">Edit</button>
                <button class="btn-delete" onclick="deleteAnimal(${animal.id})">Delete</button>
            </div>
        </div>
    `;

    return card;
}

function openAddAnimalModal(animalId = null) {
    if (currentUserType !== 'uploader') {
        alert('You must be logged in as an Animal Uploader to access this feature.');
        return;
    }

    const modal = document.getElementById('addAnimalModal');
    const form = document.getElementById('addAnimalForm');
    const title = document.getElementById('animalModalTitle');
    const note = document.getElementById('uploaderNote');
    
    if (!modal || !form) return;

    if (animalId) {
        const animal = animalsData.find(a => a.id === animalId);
        if (animal) {
            document.getElementById('animalName').value = animal.name;
            document.getElementById('animalType').value = animal.type;
            document.getElementById('animalBreed').value = animal.breed;
            document.getElementById('animalAge').value = animal.age;
            document.getElementById('animalImage').value = animal.image;
            document.getElementById('animalDescription').value = animal.description;
            document.getElementById('animalLocation').value = animal.location;
            document.getElementById('animalVaccinated').checked = animal.vaccinated;
            document.getElementById('editAnimalId').value = animalId;
            if (title) title.textContent = 'Edit Animal';
            if (animal.image && animal.image.startsWith('data:')) {
                const preview = document.getElementById('imagePreview');
                const previewImg = document.getElementById('previewImg');
                if (preview && previewImg) {
                    previewImg.src = animal.image;
                    preview.style.display = 'block';
                }
            }
        }
    } else {
        form.reset();
        document.getElementById('editAnimalId').value = '';
        if (title) title.textContent = 'Add New Animal';
        const preview = document.getElementById('imagePreview');
        if (preview) preview.style.display = 'none';
    }

    if (note && currentUser) {
        note.innerHTML = `<strong>Note:</strong> Your contact details (${currentUser.email}) will be automatically added as the uploader contact.`;
    }

    modal.style.display = 'block';
}

function closeAddAnimalModal() {
    const modal = document.getElementById('addAnimalModal');
    if (modal) {
        modal.style.display = 'none';
        document.getElementById('addAnimalForm').reset();
        const preview = document.getElementById('imagePreview');
        if (preview) preview.style.display = 'none';
        const imageUpload = document.getElementById('animalImageUpload');
        if (imageUpload) imageUpload.value = '';
    }
}

function setupAddAnimalForm() {
    const form = document.getElementById('addAnimalForm');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            saveAnimal();
        });
    }

    const imageUpload = document.getElementById('animalImageUpload');
    if (imageUpload) {
        imageUpload.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                if (typeof FileReader !== 'undefined') {
                    const reader = new FileReader();
                    reader.onload = function(event) {
                        const imageUrl = event.target.result;
                        document.getElementById('animalImage').value = imageUrl;
                        const preview = document.getElementById('imagePreview');
                        const previewImg = document.getElementById('previewImg');
                        if (preview && previewImg) {
                            previewImg.src = imageUrl;
                            preview.style.display = 'block';
                        }
                    };
                    reader.onerror = function() {
                        alert('Error reading file. Please try again.');
                    };
                    reader.readAsDataURL(file);
                } else {
                    alert('File reading is not supported in this browser. Please use an image URL instead.');
                }
            }
        });
    }

    const imageUrlInput = document.getElementById('animalImage');
    if (imageUrlInput) {
        imageUrlInput.addEventListener('input', function() {
            if (this.value && !this.value.startsWith('data:')) {
                const preview = document.getElementById('imagePreview');
                if (preview) {
                    preview.style.display = 'none';
                }
                const imageUpload = document.getElementById('animalImageUpload');
                if (imageUpload) {
                    imageUpload.value = '';
                }
            }
        });
    }
}

function saveAnimal() {
    if (currentUserType !== 'uploader') {
        alert('You must be logged in as an Animal Uploader to save animals.');
        return;
    }

    const imageUrl = document.getElementById('animalImage').value;
    if (!imageUrl) {
        alert('Please provide an image URL or upload an image file.');
        return;
    }

    const editId = document.getElementById('editAnimalId').value;
    const animalData = {
        name: document.getElementById('animalName').value,
        type: document.getElementById('animalType').value,
        breed: document.getElementById('animalBreed').value,
        age: document.getElementById('animalAge').value,
        image: imageUrl,
        description: document.getElementById('animalDescription').value,
        location: document.getElementById('animalLocation').value,
        vaccinated: document.getElementById('animalVaccinated').checked,
        uploaderName: currentUser.name,
        uploaderEmail: currentUser.email,
        uploaderPhone: '6379146933'
    };

    if (editId) {
        const index = animalsData.findIndex(a => a.id === parseInt(editId));
        if (index !== -1) {
            animalsData[index] = { ...animalsData[index], ...animalData };
        }
    } else {
        const newId = Math.max(...animalsData.map(a => a.id), 0) + 1;
        animalsData.push({ id: newId, ...animalData });
    }

    try {
        if (typeof(Storage) !== "undefined") {
            localStorage.setItem('animalsData', JSON.stringify(animalsData));
        }
    } catch (e) {
        console.error('Error saving animal data:', e);
    }
    
    if (typeof animalsData !== 'undefined') {
        renderAnimals();
        loadDashboard();
    }
    
    closeAddAnimalModal();
    alert(editId ? 'Animal updated successfully!' : 'Animal added successfully!');
}

function editAnimal(animalId) {
    if (currentUserType !== 'uploader') {
        alert('You must be logged in as an Animal Uploader to edit animals.');
        return;
    }
    openAddAnimalModal(animalId);
}

function deleteAnimal(animalId) {
    if (currentUserType !== 'uploader') {
        alert('You must be logged in as an Animal Uploader to delete animals.');
        return;
    }

    if (confirm('Are you sure you want to delete this animal?')) {
        const index = animalsData.findIndex(a => a.id === animalId);
        if (index !== -1) {
            animalsData.splice(index, 1);
            try {
                if (typeof(Storage) !== "undefined") {
                    localStorage.setItem('animalsData', JSON.stringify(animalsData));
                }
            } catch (e) {
                console.error('Error saving after delete:', e);
            }
            loadDashboard();
            renderAnimals();
            alert('Animal deleted successfully!');
        }
    }
}

function refreshAnimals() {
    loadDashboard();
    renderAnimals();
    alert('Animals list refreshed!');
}

function navigateToSection(target) {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === target) {
            link.classList.add('active');
        }
    });

    if (target === '#home' || target === '#gallery') {
        document.getElementById('gallery').style.display = 'block';
        document.getElementById('favorites').style.display = 'none';
        document.getElementById('contact').style.display = 'block';
        const dashboard = document.getElementById('dashboard');
        if (dashboard) dashboard.style.display = 'none';
    } else if (target === '#favorites') {
        document.getElementById('gallery').style.display = 'none';
        document.getElementById('favorites').style.display = 'block';
        document.getElementById('contact').style.display = 'block';
        const dashboard = document.getElementById('dashboard');
        if (dashboard) dashboard.style.display = 'none';
        updateFavoritesDisplay();
    } else if (target === '#contact') {
        document.getElementById('gallery').style.display = 'block';
        document.getElementById('favorites').style.display = 'none';
        document.getElementById('contact').style.display = 'block';
        const dashboard = document.getElementById('dashboard');
        if (dashboard) dashboard.style.display = 'none';
    } else if (target === '#dashboard') {
        if (currentUserType === 'uploader') {
            document.getElementById('gallery').style.display = 'none';
            document.getElementById('favorites').style.display = 'none';
            document.getElementById('contact').style.display = 'none';
            const dashboard = document.getElementById('dashboard');
            if (dashboard) {
                dashboard.style.display = 'block';
                loadDashboard();
            }
        } else {
            alert('You must be logged in as an Animal Uploader to access the dashboard.');
            navigateToSection('#home');
        }
    }

    const element = document.querySelector(target);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

window.toggleFavorite = toggleFavorite;
window.scrollToForm = scrollToForm;
window.closeThankYouModal = closeThankYouModal;
window.openLoginModal = openLoginModal;
window.closeLoginModal = closeLoginModal;
window.handleLogout = handleLogout;
window.openAddAnimalModal = openAddAnimalModal;
window.closeAddAnimalModal = closeAddAnimalModal;
window.editAnimal = editAnimal;
window.deleteAnimal = deleteAnimal;
window.refreshAnimals = refreshAnimals;
