(function () {
    'use strict';

    var FEE = 0.05;
    var PV_PRICE = 1;

    var TYPES = {
        inperson: 'في الحضوري القاعة والإعاشة والمواصلات هي اللي بتاكل الربح، مش المنصة.',
        online: 'الأونلاين مصاريفه قليلة: البث والتصوير، والإعلانات هي اللي بتوجع أكتر من القاعة.',
        hybrid: 'الهجين بيدفع مرتين: قاعة وحضور، وبث وتصوير. احسب الاتنين.'
    };

    // Nothing is pre-filled: every event starts with no expense lines at all.
    var STARTERS = {
        inperson: [],
        online: [],
        hybrid: []
    };

    // Each type keeps its own rows, plus whether the owner typed the total himself.
    var spend = {};
    Object.keys(STARTERS).forEach(function (key) {
        spend[key] = {
            rows: STARTERS[key].map(function (row) { return { name: row.name, amount: row.amount }; }),
            manual: false,
            total: 0
        };
    });

    var type = 'inperson';
    var shownNet = null;

    var el = {
        typeHint: document.getElementById('typeHint'),
        hero: document.getElementById('hero'),
        expenseList: document.getElementById('expenseList'),
        addExpense: document.getElementById('addExpense'),
        expTotalInput: document.getElementById('expTotalInput'),
        expHead: document.getElementById('expHead'),
        expBody: document.getElementById('expBody'),
        expHeadTotal: document.getElementById('expHeadTotal'),
        heroCur: document.getElementById('heroCur'),
        beUnit: document.getElementById('beUnit'),
        dockCur: document.getElementById('dockCur'),
        sheetHead: document.getElementById('sheetHead'),
        sheetBody: document.getElementById('sheetBody'),
        ticketCounts: [
            document.getElementById('countWorkshop'),
            document.getElementById('countPartners'),
            document.getElementById('countEarly')
        ],
        net: document.getElementById('net'),
        netWrap: document.getElementById('netWrap'),
        perTicket: document.getElementById('perTicket'),
        barBox: document.getElementById('barBox'),
        barTrack: document.getElementById('barTrack'),
        lgExp: document.getElementById('lgExp'),
        lgPlat: document.getElementById('lgPlat'),
        lgNet: document.getElementById('lgNet'),
        warn: document.getElementById('warn'),
        gross: document.getElementById('gross'),
        grossSub: document.getElementById('grossSub'),
        platform: document.getElementById('platform'),
        platformSub: document.getElementById('platformSub'),
        expenses: document.getElementById('expenses'),
        expensesSub: document.getElementById('expensesSub'),
        beTickets: document.getElementById('beTickets'),
        beSub: document.getElementById('beSub'),
        bePrice: document.getElementById('bePrice'),
        bePriceSub: document.getElementById('bePriceSub'),
        perSeat: document.getElementById('perSeat'),
        perSeatSub: document.getElementById('perSeatSub'),
        dock: document.getElementById('dock'),
        dockNet: document.getElementById('dockNet'),
        dockSub: document.getElementById('dockSub')
    };

    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function num(input) {
        var value = parseFloat(input.value);
        return isFinite(value) && value > 0 ? value : 0;
    }

    function money(value) {
        var rounded = Math.round(value * 100) / 100;
        return rounded.toLocaleString('en-US', { maximumFractionDigits: 2 });
    }

    function pct(value) {
        return (Math.round(value * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
    }

    function tween(node, from, to, duration) {
        if (calm || from === to) {
            node.textContent = money(to);
            return;
        }
        var start = performance.now();
        if (node._raf) cancelAnimationFrame(node._raf);
        function frame(now) {
            var t = Math.min(1, (now - start) / duration);
            var eased = 1 - Math.pow(1 - t, 3);
            node.textContent = money(from + (to - from) * eased);
            if (t < 1) {
                node._raf = requestAnimationFrame(frame);
            } else {
                node._raf = null;
                node.textContent = money(to);
            }
        }
        node._raf = requestAnimationFrame(frame);
    }

    function sumRows() {
        return spend[type].rows.reduce(function (total, row) {
            return total + (row.amount || 0);
        }, 0);
    }

    // One number feeds the calculation: the typed total, or the rows when he itemises.
    function spentTotal() {
        return spend[type].manual ? spend[type].total : sumRows();
    }

    function syncTotalInput() {
        var rows = spend[type].rows;
        if (spend[type].manual) {
            el.expTotalInput.value = spend[type].total;
        } else if (rows.length) {
            el.expTotalInput.value = Math.round(sumRows() * 100) / 100;
        } else {
            el.expTotalInput.value = '';
        }
    }

    // A block that can be empty closes; its header keeps the number in view.
    var openExp = { inperson: true, online: false, hybrid: true };
    var sheetOpen = false;

    function setOpen(head, body, open) {
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        body.className = open ? 'acc-body is-open' : 'acc-body';
    }

    function applyOpen() {
        setOpen(el.expHead, el.expBody, openExp[type]);
    }

    function renderExpenses(focusLast) {
        var rows = spend[type].rows;

        el.expenseList.innerHTML = rows.map(function (row, index) {
            return '<div class="exp-row" style="animation-delay:' + (index * 40) + 'ms">' +
                '<input class="exp-name" type="text" value="' + row.name.replace(/"/g, '&quot;') + '" data-name="' + index + '" placeholder="اسم المنصرف" aria-label="اسم المنصرف">' +
                '<span class="field-box exp-amount-box">' +
                '<input type="number" inputmode="decimal" min="0" step="5" value="' + (row.amount || 0) + '" data-amount="' + index + '" aria-label="مبلغ المنصرف">' +
                '</span>' +
                '<button type="button" class="exp-del" data-del="' + index + '" aria-label="امسح ' + row.name.replace(/"/g, '') + '">&times;</button>' +
                '</div>';
        }).join('');

        Array.prototype.forEach.call(el.expenseList.querySelectorAll('[data-name]'), function (input) {
            input.addEventListener('input', function () {
                spend[type].rows[parseInt(input.getAttribute('data-name'), 10)].name = input.value;
            });
        });

        Array.prototype.forEach.call(el.expenseList.querySelectorAll('[data-amount]'), function (input) {
            input.addEventListener('input', function () {
                spend[type].rows[parseInt(input.getAttribute('data-amount'), 10)].amount = parseFloat(input.value) || 0;
                spend[type].manual = false;
                syncTotalInput();
                compute();
            });
        });

        Array.prototype.forEach.call(el.expenseList.querySelectorAll('[data-del]'), function (button) {
            button.addEventListener('click', function () {
                spend[type].rows.splice(parseInt(button.getAttribute('data-del'), 10), 1);
                spend[type].manual = false;
                renderExpenses(false);
                syncTotalInput();
                compute();
            });
        });

        if (focusLast) {
            var names = el.expenseList.querySelectorAll('[data-name]');
            var last = names[names.length - 1];
            if (last) last.focus();
        }
    }

    function itemisedCount() {
        return spend[type].rows.filter(function (row) { return (row.amount || 0) > 0; }).length;
    }

    function compute() {
        var quantities = el.ticketCounts.map(function (input) { return Math.floor(num(input)); });
        var totalTickets = 0;
        var sales = 0;
        var pvCost = 0;
        var ticketTypes = [
            { name: 'الورشة', price: 20, pv: 15 },
            { name: 'الشركاء', price: 10, pv: 5 },
            { name: 'التسجيل المبكر', price: 12, pv: 7 }
        ];
        ticketTypes.forEach(function (ticket, index) {
            var quantity = quantities[index];
            totalTickets += quantity;
            sales += quantity * ticket.price;
            pvCost += quantity * ticket.pv * PV_PRICE;
        });

        var spent = spentTotal();
        var fee = FEE * sales;
        var platform = pvCost + fee;
        var net = sales - platform - spent;
        var perSeat = totalTickets > 0 ? net / totalTickets : 0;
        var margin = sales > 0 ? (net / sales) * 100 : 0;
        var unit = totalTickets > 0 ? (sales - platform) / totalTickets : 0;
        var beTickets = unit > 0 ? Math.ceil(spent / unit) : Infinity;
        var bePrice = totalTickets > 0 ? (spent + pvCost) / (totalTickets * (1 - FEE)) : null;

        var hasExpenses = spend[type].manual || spend[type].rows.length > 0;
        var ready = totalTickets > 0;
        var countsSummary = ticketTypes.map(function (ticket, index) {
            return ticket.name + ': ' + quantities[index];
        }).join(' · ');

        if (!ready) {
            // Blank page: show dashes and a prompt, never a zero and never a warning.
            shownNet = null;
            el.net.textContent = '—';
            el.dockNet.textContent = '—';
            el.heroCur.hidden = true;
            el.dockCur.hidden = true;
            el.beUnit.hidden = true;
            el.hero.className = 'hero is-blank';
            el.netWrap.className = 'hero-value';
            el.perTicket.textContent = 'أدخل عدد التذاكر المتوقع';
            el.gross.textContent = '—';
            el.grossSub.textContent = '';
            el.platform.textContent = '—';
            el.platformSub.textContent = '';
            el.expenses.textContent = hasExpenses ? money(spent) : '—';
            el.expHeadTotal.textContent = hasExpenses ? '$' + money(spent) : '—';
            el.expensesSub.textContent = hasExpenses
                ? (spend[type].manual ? 'كتبت الإجمالي بنفسك، مش من البنود' : itemisedCount() + ' بنود انت كتبتها')
                : 'ما حطيت منصرفات لسه';
            el.perSeat.textContent = '—';
            el.perSeatSub.textContent = '';
            el.beTickets.textContent = '—';
            el.beSub.textContent = 'أدخل عدد التذاكر المتوقع';
            el.bePrice.textContent = '—';
            el.bePriceSub.textContent = 'أدخل عدد التذاكر المتوقع';
            el.dockSub.textContent = '';
            el.warn.textContent = '';
            el.warn.hidden = true;
            el.barBox.hidden = true;
            return;
        }

        el.heroCur.hidden = false;
        el.dockCur.hidden = false;
        el.beUnit.hidden = false;

        if (shownNet === null) {
            el.net.textContent = money(net);
            el.dockNet.textContent = money(net);
        } else {
            tween(el.net, shownNet, net, 420);
            tween(el.dockNet, shownNet, net, 420);
            el.dock.className = net < 0 ? 'dock bump' : 'dock bump';
            window.clearTimeout(el.dock._t);
            el.dock._t = window.setTimeout(function () { el.dock.className = 'dock'; }, 220);
        }
        shownNet = net;

        el.hero.className = net < 0 ? 'hero is-negative' : 'hero';
        el.netWrap.className = 'hero-value';
        el.perTicket.textContent = money(perSeat) + ' دولار للتذكرة، و' + pct(margin) + '% هامش';

        el.gross.textContent = money(sales);
        el.grossSub.textContent = totalTickets + ' تذكرة متوقعة (' + countsSummary + ')';

        el.platform.textContent = money(platform);
        el.platformSub.textContent = 'PV ' + money(pvCost) + ' + 5% ' + money(fee);

        el.expenses.textContent = money(spent);
        el.expHeadTotal.textContent = hasExpenses ? '$' + money(spent) : '—';
        if (spent <= 0) {
            el.expensesSub.textContent = 'ما حطيت منصرفات لسه';
        } else if (spend[type].manual) {
            el.expensesSub.textContent = 'كتبت الإجمالي بنفسك، مش من البنود';
        } else {
            el.expensesSub.textContent = itemisedCount() + ' بنود انت كتبتها';
        }

        el.beTickets.textContent = isFinite(beTickets) ? beTickets : '—';
        el.beSub.textContent = isFinite(beTickets)
            ? (beTickets <= totalTickets
                ? 'من أصل ' + totalTickets + ' تذكرة متوقعة'
                : 'أكتر من العدد المتوقع (' + totalTickets + ' تذكرة)')
            : 'متوسط المساهمة بعد المنصة صفر أو أقل';

        el.bePrice.textContent = bePrice === null ? '—' : money(bePrice);
        el.bePriceSub.textContent = bePrice === null
            ? 'أدخل عدد التذاكر المتوقع'
            : 'متوسط السعر المطلوب بنفس توزيع الأنواع (' + totalTickets + ' تذكرة)';

        el.perSeat.textContent = money(perSeat);
        el.perSeatSub.textContent = 'صافي كل تذكرة بعد كل شي';

        drawBar(spent, platform, net, sales);

        var warn = '';
        if (unit <= 0) {
            warn = 'متوسط مساهمة التذاكر بعد الـPV والـ5% صفر أو سالب، مافي تعادل بنفس التوزيع.';
        } else if (net < 0) {
            warn = 'الصافي سالب عند عدد التذاكر المتوقع (' + totalTickets + '). محتاج ' + beTickets + ' تذكرة عشان تغطي.';
        } else if (isFinite(beTickets) && beTickets > totalTickets) {
            warn = 'نقطة التعادل ' + beTickets + ' تذكرة، وده أكتر من العدد المتوقع (' + totalTickets + ').';
        }
        var changed = el.warn.textContent !== warn;
        el.warn.textContent = warn;
        el.warn.hidden = warn === '';
        if (changed && warn) {
            el.warn.style.animation = 'none';
            void el.warn.offsetWidth;
            el.warn.style.animation = '';
        }

        el.dockSub.textContent = isFinite(beTickets) ? 'التعادل ' + beTickets + ' تذكرة' : '';
    }

    function drawBar(spent, platform, net, sales) {
        if (sales <= 0 || net <= 0) {
            el.barBox.hidden = true;
            return;
        }
        el.barBox.hidden = false;
        el.barTrack.innerHTML =
            '<span class="bar-seg exp" style="width:' + ((spent / sales) * 100) + '%"></span>' +
            '<span class="bar-seg plat" style="width:' + ((platform / sales) * 100) + '%"></span>' +
            '<span class="bar-seg net" style="width:' + ((net / sales) * 100) + '%"></span>';

        el.lgExp.textContent = money(spent);
        el.lgPlat.textContent = money(platform);
        el.lgNet.textContent = money(net);
    }

    function setTeach(text) {
        if (calm) {
            el.typeHint.textContent = text;
            return;
        }
        el.typeHint.classList.add('is-swapping');
        window.setTimeout(function () {
            el.typeHint.textContent = text;
            el.typeHint.classList.remove('is-swapping');
        }, 150);
    }

    Array.prototype.forEach.call(document.querySelectorAll('.type'), function (button) {
        button.addEventListener('click', function () {
            if (button.getAttribute('data-type') === type) return;
            type = button.getAttribute('data-type');
            Array.prototype.forEach.call(document.querySelectorAll('.type'), function (other) {
                var on = other === button;
                other.className = on ? 'type is-on' : 'type';
                other.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            setTeach(TYPES[type]);
            applyOpen();
            renderExpenses(false);
            syncTotalInput();
            compute();
        });
    });

    el.expHead.addEventListener('click', function () {
        openExp[type] = !openExp[type];
        applyOpen();
    });

    el.sheetHead.addEventListener('click', function () {
        sheetOpen = !sheetOpen;
        setOpen(el.sheetHead, el.sheetBody, sheetOpen);
    });

    el.addExpense.addEventListener('click', function () {
        spend[type].rows.push({ name: '', amount: 0 });
        spend[type].manual = false;
        renderExpenses(true);
        syncTotalInput();
        compute();
    });

    // Typing a total is the other way to give the same number: the rows go back to empty.
    el.expTotalInput.addEventListener('input', function () {
        spend[type].manual = true;
        spend[type].total = parseFloat(el.expTotalInput.value) || 0;
        var cleared = false;
        spend[type].rows.forEach(function (row) {
            if (row.amount) { row.amount = 0; cleared = true; }
        });
        if (cleared) renderExpenses(false);
        compute();
    });
    el.ticketCounts.forEach(function (input) {
        input.addEventListener('input', compute);
    });

    el.typeHint.textContent = TYPES[type];
    applyOpen();
    setOpen(el.sheetHead, el.sheetBody, sheetOpen);
    renderExpenses(false);
    syncTotalInput();
    compute();
})();
