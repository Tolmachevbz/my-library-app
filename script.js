// ===== Personal Library Application =====
// Хранилище книг (в памяти)
let books = JSON.parse(localStorage.getItem('library_books')) || [];
let editingBookId = null;

// ===== DOM Elements =====
const bookForm = document.getElementById('book-form');
const bookList = document.getElementById('book-list');
const filterStatus = document.getElementById('filter-status');
const searchInput = document.getElementById('search');
const clearFormBtn = document.getElementById('clear-form');
const genreTags = document.querySelectorAll('.genre-tag');
const stars = document.querySelectorAll('.star');

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
    renderBooks();
    updateStats();
    setupEventListeners();
});

// ===== Event Listeners =====
function setupEventListeners() {
    // Form submission
    bookForm.addEventListener('submit', handleFormSubmit);

    // Clear form
    clearFormBtn.addEventListener('click', clearForm);

    // Filter and search
    filterStatus.addEventListener('change', renderBooks);
    searchInput.addEventListener('input', renderBooks);

    // Genre tags
    genreTags.forEach(tag => {
        tag.addEventListener('click', () => {
            tag.classList.toggle('active');
        });
    });

    // Rating stars
    stars.forEach((star, index) => {
        star.addEventListener('click', () => {
            setRating(index + 1);
        });
    });
}

// ===== Form Handling =====
function handleFormSubmit(e) {
    e.preventDefault();

    const bookData = {
        id: editingBookId || Date.now(),
        title: document.getElementById('title').value.trim(),
        author: document.getElementById('author').value.trim(),
        year: document.getElementById('year').value,
        genres: getSelectedGenres(),
        status: document.querySelector('input[name="status"]:checked').value,
        rating: document.getElementById('rating').value,
        notes: document.getElementById('notes').value.trim()
    };

    if (editingBookId) {
        // Update existing book
        const index = books.findIndex(b => b.id === editingBookId);
        if (index !== -1) {
            books[index] = bookData;
        }
        editingBookId = null;
        document.querySelector('.btn-primary').innerHTML = '<i class="fas fa-save"></i> Добавить в библиотеку';
    } else {
        // Add new book
        books.push(bookData);
    }

    saveBooks();
    renderBooks();
    updateStats();
    clearForm();
}

function getSelectedGenres() {
    const selected = [];
    genreTags.forEach(tag => {
        if (tag.classList.contains('active')) {
            selected.push(tag.dataset.genre);
        }
    });
    const customGenre = document.getElementById('custom-genre').value.trim();
    if (customGenre) {
        selected.push(customGenre);
    }
    return selected;
}

function setSelectedGenres(genres) {
    genreTags.forEach(tag => {
        tag.classList.remove('active');
        if (genres.includes(tag.dataset.genre)) {
            tag.classList.add('active');
        }
    });
}

function setRating(value) {
    document.getElementById('rating').value = value;
    stars.forEach((star, index) => {
        if (index < value) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

function clearForm() {
    bookForm.reset();
    setRating(0);
    genreTags.forEach(tag => tag.classList.remove('active'));
    editingBookId = null;
    document.querySelector('.btn-primary').innerHTML = '<i class="fas fa-save"></i> Добавить в библиотеку';
}

// ===== Render Books =====
function renderBooks() {
    const filter = filterStatus.value;
    const search = searchInput.value.toLowerCase();

    let filteredBooks = books.filter(book => {
        // Filter by status
        if (filter !== 'all' && book.status !== filter) {
            return false;
        }
        // Filter by search
        if (search && !book.title.toLowerCase().includes(search) && 
            !book.author.toLowerCase().includes(search)) {
            return false;
        }
        return true;
    });

    if (filteredBooks.length === 0) {
        bookList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-book-open fa-3x"></i>
                <h3>${books.length === 0 ? 'Ваша библиотека пуста' : 'Ничего не найдено'}</h3>
                <p>${books.length === 0 ? 'Добавьте первую книгу, используя форму слева' : 'Попробуйте изменить фильтры или поиск'}</p>
            </div>
        `;
        return;
    }

    bookList.innerHTML = filteredBooks.map(book => `
        <div class="book-card ${book.status}">
            <div class="book-title">${escapeHtml(book.title)}</div>
            <div class="book-author">
                <i class="fas fa-user"></i> ${escapeHtml(book.author)}
            </div>
            <div class="book-meta">
                <span><i class="fas fa-calendar"></i> ${book.year || 'Не указан'}</span>
            </div>
            ${book.genres.length > 0 ? `
                <div class="book-genres">
                    ${book.genres.map(g => `<span class="book-genre">${escapeHtml(g)}</span>`).join('')}
                </div>
            ` : ''}
            <div class="book-status status-${book.status}">
                ${getStatusText(book.status)}
            </div>
            ${book.rating > 0 ? `
                <div class="book-rating">
                    ${'★'.repeat(book.rating)}${'☆'.repeat(5 - book.rating)}
                </div>
            ` : ''}
            ${book.notes ? `<div class="book-notes">"${escapeHtml(book.notes)}"</div>` : ''}
            <div class="book-actions">
                <button class="btn-icon btn-edit" onclick="editBook(${book.id})" title="Редактировать">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon btn-delete" onclick="deleteBook(${book.id})" title="Удалить">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function getStatusText(status) {
    const statuses = {
        'planned': 'Запланирована',
        'reading': 'Читаю сейчас',
        'read': 'Прочитана'
    };
    return statuses[status] || status;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== Edit & Delete =====
function editBook(id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    editingBookId = id;
    document.getElementById('title').value = book.title;
    document.getElementById('author').value = book.author;
    document.getElementById('year').value = book.year;
    document.getElementById('notes').value = book.notes;
    setSelectedGenres(book.genres);
    setRating(book.rating);

    // Set status radio
    document.querySelectorAll('input[name="status"]').forEach(radio => {
        radio.checked = (radio.value === book.status);
    });

    document.querySelector('.btn-primary').innerHTML = '<i class="fas fa-save"></i> Сохранить изменения';

    // Scroll to form
    document.querySelector('.sidebar').scrollIntoView({ behavior: 'smooth' });
}

function deleteBook(id) {
    if (confirm('Вы уверены, что хотите удалить эту книгу?')) {
        books = books.filter(b => b.id !== id);
        saveBooks();
        renderBooks();
        updateStats();
    }
}

// ===== Statistics =====
function updateStats() {
    document.getElementById('total-books').textContent = books.length;
    document.getElementById('read-books').textContent = books.filter(b => b.status === 'read').length;
    document.getElementById('planned-books').textContent = books.filter(b => b.status === 'planned').length;
}

// ===== Storage =====
function saveBooks() {
    localStorage.setItem('library_books', JSON.stringify(books));
}
