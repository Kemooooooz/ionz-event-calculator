(function () {
    'use strict';

    var FEE = 0.05;
    var PV_PRICE = 1;

    var TYPES = {
        inperson: 'في الحضوري القاعة والإعاشة والمواصلات هي اللي بتاكل الربح، مش المنصة.',
        online: 'الأونلاين مصاريفه قليلة: البث والتصوير، والإعلانات هي اللي بتوجع أكتر من القاعة.',
        hybrid: 'الهجين بيدفع مرتين: قاعة وحضور، وبث وتصوير. احسب الاتنين.'
    };

    var STARTERS = {
        inperson: [{ name: 'قاعة / إيجار', amount: 150 }, { name: 'إعاشة وضيافة', amount: 80 }],
        online: [{ name: 'اشتراك زوم / بث', amount: 60 }, { name: 'إعلانات', amount: 150 }],
        hybrid: [{ name: 'قاعة / إيجار', amount: 150 }, { name: 'بث وتصوير', amount: 120 }]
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

    var el = {
        typeHint: document.getElementById('typeHint'),
        expenseList: document.getElementById('expenseList'),
        addExpense: document.getElementById('addExpense'),
        expTotalInput: document.getElementById('expTotalInput'),
        price: document.getElementById('price'),
        seats: document.getElementById('seats'),
        sold: document.getElementById('sold'),
        pv: document.getElementById('pv'),
        refund: document.getElementById('refund'),
        reverses: document.getElementById('reverses'),
        refundHint: document.getElementById('refundHint'),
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
        dockNet: document.getElementById('dockNet'),
        dockSub: document.getElementById('dockSub')
    };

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
        el.expTotalInput.value = spend[type].manual ? spend[type].total : Math.round(sumRows() * 100) / 100;
    }

    function renderExpenses(focusLast) {
        var rows = spend[type].rows;

        el.expenseList.innerHTML = rows.map(function (row, index) {
            return '<div class="exp-row">' +
                '<input class="exp-name" type="text" value="' + row.name.replace(/"/g, '&quot;') + '" data-name="' + index + '" placeholder="اسم المنصرف" aria-label="اسم المنصرف">' +
                '<span class="field-box exp-amount-box">' +
                '<input type="number" inputmode="decimal" min="0" step="5" value="' + (row.amount || 0) + '" data-amount="' + index + '" aria-label="مبلغ المنصرف">' +
                '<span class="unit">دولار</span>' +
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
        var price = num(el.price);
        var seats = num(el.seats);
        var sold = num(el.sold);
        var pv = num(el.pv);
        var refundRate = Math.min(num(el.refund), 100) / 100;
        var reverses = el.reverses.checked;
        var spent = spentTotal();

        var refunded = sold * refundRate;
        var paid = sold - refunded;
        var salesBefore = sold * price;
        var sales = paid * price;

        var pvCost, fee;
        if (reverses) {
            pvCost = pv * PV_PRICE * paid;
            fee = FEE * sales;
        } else {
            pvCost = pv * PV_PRICE * sold;
            fee = FEE * salesBefore;
        }

        var platform = pvCost + fee;
        var net = sales - platform - spent;
        var perSeat = sold > 0 ? net / sold : 0;
        var margin = sales > 0 ? (net / sales) * 100 : 0;

        var unit = price * (1 - FEE) - pv * PV_PRICE;
        var beTickets = unit > 0 ? Math.ceil(spent / unit) : Infinity;
        var bePrice = sold > 0 ? (spent + sold * pv * PV_PRICE) / (sold * (1 - FEE)) : null;

        el.net.textContent = money(net);
        el.netWrap.className = net < 0 ? 'hero-value negative' : 'hero-value';
        el.perTicket.textContent = sold > 0
            ? money(perSeat) + ' دولار للتذكرة، و' + pct(margin) + '% هامش'
            : 'حدد عدد التذاكر المتوقع بيعها';

        el.gross.textContent = money(sales);
        el.grossSub.textContent = refunded > 0
            ? 'قبل الاسترداد ' + money(salesBefore) + '، و' + money(refunded) + ' تذكرة اتردت'
            : sold + ' تذكرة × ' + money(price) + ' دولار';

        el.platform.textContent = money(platform);
        el.platformSub.textContent = 'PV ' + money(pvCost) + ' + 5% ' + money(fee);

        el.expenses.textContent = money(spent);
        if (spent <= 0) {
            el.expensesSub.textContent = 'ما حطيت منصرفات لسه';
        } else if (spend[type].manual) {
            el.expensesSub.textContent = 'كتبت الإجمالي بنفسك، مش من البنود';
        } else {
            el.expensesSub.textContent = itemisedCount() + ' بنود انت كتبتها';
        }

        el.beTickets.textContent = isFinite(beTickets) ? beTickets : '—';
        el.beSub.textContent = isFinite(beTickets)
            ? (beTickets <= seats
                ? 'من أصل ' + seats + ' كرسي، وانت متوقع ' + sold
                : 'أكتر من الـ' + seats + ' كرسي المتاحين')
            : 'التذكرة ما بتغطي الـPV والـ5%';

        el.bePrice.textContent = bePrice === null ? '—' : money(bePrice);
        el.bePriceSub.textContent = bePrice === null
            ? 'حدد عدد التذاكر الأول'
            : 'عند ' + sold + ' تذكرة، عشان تغطي المنصرفات';

        el.perSeat.textContent = money(perSeat);
        el.perSeatSub.textContent = 'صافي كل تذكرة بعد كل شي';

        drawBar(spent, platform, net, sales);

        var warn = '';
        if (unit <= 0) {
            warn = 'بعد الـPV والـ5% التذكرة ما بتغطي نفسها. زوّد السعر أو قلّل الـPV.';
        } else if (sold > seats) {
            warn = 'التذاكر المتوقعة (' + sold + ') أكتر من الكراسي المتاحة (' + seats + ').';
        } else if (net < 0) {
            warn = 'الصافي سالب. لازم تبيع ' + beTickets + ' تذكرة عشان تغطي، وانت متوقع ' + sold + '.';
        } else if (isFinite(beTickets) && beTickets > seats) {
            warn = 'نقطة التعادل ' + beTickets + ' تذكرة، وده أكتر من الكراسي المتاحة (' + seats + ').';
        }
        el.warn.textContent = warn;
        el.warn.hidden = warn === '';

        el.dockNet.textContent = money(net);
        el.dockNet.parentNode.className = net < 0 ? 'dock-value negative' : 'dock-value';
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

    function refundHint() {
        var price = num(el.price);
        var pv = num(el.pv);
        var reverses = el.reverses.checked;
        var lost = reverses ? price : price + pv * PV_PRICE + price * FEE;
        el.refundHint.textContent = reverses
            ? 'التذكرة المستردة بتكلفك ' + money(lost) + ' دولار: سعرها بس، لأن المنصة بترجع حقها.'
            : 'التذكرة المستردة بتكلفك ' + money(lost) + ' دولار: سعرها + الـPV + الـ5% اللي عليها، والكرسي بيروح.';
    }

    Array.prototype.forEach.call(document.querySelectorAll('.type'), function (button) {
        button.addEventListener('click', function () {
            type = button.getAttribute('data-type');
            Array.prototype.forEach.call(document.querySelectorAll('.type'), function (other) {
                var on = other === button;
                other.className = on ? 'type is-on' : 'type';
                other.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            el.typeHint.textContent = TYPES[type];
            renderExpenses(false);
            syncTotalInput();
            compute();
        });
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

    [el.price, el.seats, el.sold, el.pv, el.refund].forEach(function (input) {
        input.addEventListener('input', function () {
            compute();
            refundHint();
        });
    });

    el.reverses.addEventListener('change', function () {
        compute();
        refundHint();
    });

    el.typeHint.textContent = TYPES[type];
    renderExpenses(false);
    syncTotalInput();
    compute();
    refundHint();
})();
