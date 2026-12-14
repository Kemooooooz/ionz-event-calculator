(function () {
    'use strict';

    var FEE = 0.05;
    var PV_PRICE = 1;

    var TYPES = {
        inperson: {
            hint: 'في الحضوري القاعة والإعاشة والمواصلات هي اللي بتاكل الربح، مش المنصة.',
            main: [
                { id: 'hall', label: 'قاعة / إيجار' },
                { id: 'catering', label: 'إعاشة وضيافة' },
                { id: 'transport', label: 'مواصلات ونقل' },
                { id: 'photo', label: 'تصوير' }
            ],
            extra: [
                { id: 'printing', label: 'طباعة وتوزيع' },
                { id: 'decor', label: 'ديكور ولوجستيات' },
                { id: 'ads', label: 'إعلانات' },
                { id: 'certs', label: 'شهادات وهدايا' }
            ]
        },
        online: {
            hint: 'الأونلاين مصاريفه قليلة: البث والتصوير، والإعلانات هي اللي بتوجع أكتر من القاعة.',
            main: [
                { id: 'zoom', label: 'اشتراك زوم / بث' },
                { id: 'studio', label: 'استوديو أو تصوير' },
                { id: 'ads', label: 'إعلانات' }
            ],
            extra: [
                { id: 'edit', label: 'مونتاج وتحرير' },
                { id: 'design', label: 'تصميم الصفحة والثمبنيل' },
                { id: 'data', label: 'نت أو باقة بيانات' }
            ]
        },
        hybrid: {
            hint: 'الهجين بيدفع مرتين: قاعة وحضور، وبث وتصوير. احسب الاتنين.',
            main: [
                { id: 'hall', label: 'قاعة / إيجار' },
                { id: 'catering', label: 'إعاشة وضيافة' },
                { id: 'transport', label: 'مواصلات ونقل' },
                { id: 'studio', label: 'بث وتصوير' }
            ],
            extra: [
                { id: 'ads', label: 'إعلانات' },
                { id: 'printing', label: 'طباعة وتوزيع' },
                { id: 'edit', label: 'مونتاج وتحرير' },
                { id: 'decor', label: 'ديكور ولوجستيات' }
            ]
        }
    };

    var values = { hall: 150, catering: 80, transport: 40, photo: 30 };
    var type = 'inperson';

    var el = {
        typeHint: document.getElementById('typeHint'),
        expenseMain: document.getElementById('expenseMain'),
        expenseExtra: document.getElementById('expenseExtra'),
        expTotal: document.getElementById('expTotal'),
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
        dock: document.getElementById('dock'),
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

    function fieldMarkup(field, index) {
        return '<label class="field">' +
            '<span class="field-label">' + field.label + '</span>' +
            '<span class="field-box">' +
            '<input type="number" inputmode="decimal" min="0" step="5" value="' + (values[field.id] || 0) + '" data-exp="' + field.id + '" aria-label="' + field.label + '">' +
            '<span class="unit">دولار</span>' +
            '</span></label>';
    }

    function renderType() {
        var config = TYPES[type];
        el.typeHint.textContent = config.hint;
        el.expenseMain.innerHTML = config.main.map(fieldMarkup).join('');
        el.expenseExtra.innerHTML = config.extra.map(fieldMarkup).join('');

        Array.prototype.forEach.call(document.querySelectorAll('[data-exp]'), function (input) {
            input.addEventListener('input', function () {
                values[input.getAttribute('data-exp')] = parseFloat(input.value) || 0;
                compute();
            });
        });
    }

    function sumExpenses() {
        var total = 0;
        TYPES[type].main.concat(TYPES[type].extra).forEach(function (field) {
            total += values[field.id] || 0;
        });
        return total;
    }

    function compute() {
        var price = num(el.price);
        var seats = num(el.seats);
        var sold = num(el.sold);
        var pv = num(el.pv);
        var refundRate = Math.min(num(el.refund), 100) / 100;
        var reverses = el.reverses.checked;
        var expenses = sumExpenses();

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
        var net = sales - platform - expenses;
        var perSeat = sold > 0 ? net / sold : 0;
        var margin = sales > 0 ? (net / sales) * 100 : 0;

        var unit = price * (1 - FEE) - pv * PV_PRICE;
        var beTickets = unit > 0 ? Math.ceil(expenses / unit) : Infinity;
        var bePrice = sold > 0 ? (expenses + sold * pv * PV_PRICE) / (sold * (1 - FEE)) : null;

        el.expTotal.textContent = money(expenses);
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

        el.expenses.textContent = money(expenses);
        el.expensesSub.textContent = expenses > 0
            ? 'من نوع الفعالية: ' + typeLabel(type)
            : 'ما حطيت منصرفات لسه';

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

        drawBar(expenses, platform, net, sales);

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

    function drawBar(expenses, platform, net, sales) {
        if (sales <= 0 || net <= 0) {
            el.barBox.hidden = true;
            return;
        }
        el.barBox.hidden = false;
        var expShare = (expenses / sales) * 100;
        var platShare = (platform / sales) * 100;
        var netShare = (net / sales) * 100;

        el.barTrack.innerHTML =
            '<span class="bar-seg exp" style="width:' + expShare + '%"></span>' +
            '<span class="bar-seg plat" style="width:' + platShare + '%"></span>' +
            '<span class="bar-seg net" style="width:' + netShare + '%"></span>';

        el.lgExp.textContent = money(expenses);
        el.lgPlat.textContent = money(platform);
        el.lgNet.textContent = money(net);
    }

    function typeLabel(key) {
        return key === 'online' ? 'أونلاين' : key === 'hybrid' ? 'هجين' : 'حضوري';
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
            renderType();
            compute();
        });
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

    renderType();
    compute();
    refundHint();
})();
