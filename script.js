(function() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const HISTORY_KEY = 'shelfLifeHistory';
    let selectedDate = new Date(today);
    let shelfDays = 14;
    let history = [];

    const calendarWrapper = document.getElementById('calendarWrapper');
    const infoBar = document.getElementById('infoBar');
    const shelfDaysInput = document.getElementById('shelfDays');
    const productionInput = document.getElementById('productionDate');
    const historyBtnsContainer = document.getElementById('historyBtns');

    const monthNames = [
        'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ];
    const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    function getEpoch(d) { return Math.floor(d.getTime() / 86400000); }
    function addDays(date, days) { const res = new Date(date); res.setDate(res.getDate() + days); return res; }
    function isSameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
    function formatDate(d) { return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; }
    function formatDateISO(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

    function loadHistory() {
        try {
            const stored = localStorage.getItem(HISTORY_KEY);
            if (stored) {
                history = JSON.parse(stored).map(Number).filter(n => !isNaN(n) && n > 0);
            }
            if (history.length === 0) {
                history = [7, 10, 14, 21, 30];
                saveHistory();
            }
        } catch (e) {
            history = [7, 10, 14, 21, 30];
            saveHistory();
        }
    }

    function saveHistory() {
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) {}
    }

    function addToHistory(val) {
        const num = parseInt(val);
        if (isNaN(num) || num < 1) return;
        history = history.filter(h => h !== num);
        history.unshift(num);
        if (history.length > 5) history.pop();
        saveHistory();
        renderHistory();
    }

    function renderHistory() {
        historyBtnsContainer.innerHTML = '';
        history.forEach(val => {
            const btn = document.createElement('button');
            btn.className = 'hist-btn';
            btn.textContent = val;
            btn.addEventListener('click', () => {
                shelfDays = val;
                shelfDaysInput.value = val;
                render();
            });
            historyBtnsContainer.appendChild(btn);
        });
    }

    function render() {
        productionInput.value = formatDateISO(selectedDate);
        calendarWrapper.innerHTML = '';

        const expirationDate = shelfDays > 0 ? addDays(selectedDate, shelfDays - 1) : today;
        const referenceEnd = expirationDate > today ? expirationDate : today;
        const cutoffDate = addDays(referenceEnd, 2);

        let currentMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const cutoffMonth = new Date(cutoffDate.getFullYear(), cutoffDate.getMonth(), 1);

        const prodEpoch = getEpoch(selectedDate);
        const endValidEpoch = shelfDays > 0 ? getEpoch(expirationDate) : -Infinity;

        while (currentMonth <= cutoffMonth) {
            const y = currentMonth.getFullYear();
            const m = currentMonth.getMonth();

            const block = document.createElement('div');
            block.className = 'month-block';

            const title = document.createElement('div');
            title.className = 'month-title';
            title.textContent = `${monthNames[m]} ${y}`;
            block.appendChild(title);

            const header = document.createElement('div');
            header.className = 'weekday-header';
            dayNames.forEach(d => { const sp = document.createElement('span'); sp.textContent = d; header.appendChild(sp); });
            block.appendChild(header);

            const grid = document.createElement('div');
            grid.className = 'days-grid';

            const firstDay = new Date(y, m, 1);
            const daysInMonth = new Date(y, m + 1, 0).getDate();
            const startOffset = (firstDay.getDay() + 6) % 7;

            for (let i = 0; i < startOffset; i++) {
                const empty = document.createElement('div');
                empty.className = 'day-cell empty';
                grid.appendChild(empty);
            }

            for (let day = 1; day <= daysInMonth; day++) {
                const currentDay = new Date(y, m, day);
                if (currentDay > cutoffDate) break;

                const cell = document.createElement('div');
                cell.className = 'day-cell';
                cell.textContent = day;

                const curEpoch = getEpoch(currentDay);
                const isToday = isSameDay(currentDay, today);
                const isSelected = isSameDay(currentDay, selectedDate);

                if (isToday) cell.classList.add('today-marker');
                if (isSelected) cell.classList.add('selected');

                if (shelfDays > 0) {
                    if (curEpoch === endValidEpoch) {
                        cell.classList.add('last-valid');
                    } else if (curEpoch > prodEpoch && curEpoch < endValidEpoch) {
                        cell.classList.add('valid');
                    } else if (curEpoch > endValidEpoch) {
                        cell.classList.add('expired');
                    }
                }

                cell.addEventListener('click', () => {
                    selectedDate = new Date(currentDay);
                    render();
                });

                grid.appendChild(cell);
            }

            block.appendChild(grid);
            calendarWrapper.appendChild(block);

            currentMonth.setMonth(currentMonth.getMonth() + 1);
        }

        updateInfo();
    }

    function updateInfo() {
        infoBar.innerHTML = '';
        if (!selectedDate || shelfDays <= 0) {
            infoBar.innerHTML = '<p style="color:#64748b;">Укажите дату и срок</p>';
            return;
        }

        const validEnd = addDays(selectedDate, shelfDays - 1);
        const daysLeft = Math.ceil((validEnd.getTime() - today.getTime()) / 86400000);
        const isExpired = daysLeft < 0;

        const items = [
            { label: 'Дата производства', value: formatDate(selectedDate), cls: 'selected-val' },
            { label: 'Срок годности', value: `${shelfDays} дн.`, cls: 'selected-val' },
            { label: 'Годен до', value: formatDate(validEnd), cls: isExpired ? 'expired-val' : 'valid' },
            { label: isExpired ? 'Просрочено' : 'Осталось', value: `${Math.abs(daysLeft)} дн.`, cls: isExpired ? 'expired-val' : 'days-left' }
        ];

        items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'info-item';
            el.innerHTML = `<span class="info-label">${item.label}</span><span class="info-value ${item.cls}">${item.value}</span>`;
            infoBar.appendChild(el);
        });
    }

    productionInput.addEventListener('input', (e) => {
        if (e.target.value) {
            selectedDate = new Date(e.target.value + 'T00:00:00');
            render();
        }
    });

    shelfDaysInput.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        if (!isNaN(val) && val > 0) {
            shelfDays = val;
            render();
        }
    });

    shelfDaysInput.addEventListener('change', (e) => addToHistory(e.target.value));
    shelfDaysInput.addEventListener('blur', (e) => addToHistory(e.target.value));

    loadHistory();
    renderHistory();
    render();
})();