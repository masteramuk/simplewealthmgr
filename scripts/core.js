const Core = {
    charts: {},

    init() {
        Store.init();
        Payroll.ensureData();
        this.initControls();
        this.refreshInputs();
        this.run();
        setInterval(() => Store.updateSaveBadge(), 60000);
    },

    initControls() {
        const setOptions = (id, values, label) => {
            const el = $(id);
            if (!el) return;
            el.innerHTML = [`<option value="">${label}</option>`]
                .concat(values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`))
                .join('');
        };

        setOptions('asset-filter-category', AppConfig.assetCategories, 'All asset categories');
        setOptions('liability-filter-category', AppConfig.liabilityCategories, 'All debt categories');
    },

    refreshInputs() {
        Payroll.ensureData();
        this.applyForecastInputs();
    },

    getForecastState() {
        return {
            ...AppConfig.defaultForecast,
            ...(Store.data.forecast || {})
        };
    },

    applyForecastInputs() {
        const forecast = this.getForecastState();
        const bindings = {
            'sim-age': forecast.currentAge,
            'sim-retire': forecast.retirementAge,
            'sim-growth': forecast.expectedGrowth,
            'sim-debt': forecast.newLoanCommitment,
            'proj-years': forecast.projectionYears,
            'sim-life-expectancy': forecast.lifeExpectancy,
            'sim-retirement-spend': forecast.retirementMonthlySpend,
            'sim-retirement-mode': forecast.retirementMode
        };

        Object.entries(bindings).forEach(([id, value]) => {
            const el = $(id);
            if (el && document.activeElement !== el) el.value = value;
        });
        set('proj-years-val', `${safe(parseInt(forecast.projectionYears, 10)) || AppConfig.defaultForecast.projectionYears}Y`);
    },

    syncForecastInputs() {
        const next = {
            currentAge: Math.max(18, parseInt($('sim-age')?.value || AppConfig.defaultForecast.currentAge, 10)),
            retirementAge: Math.max(18, parseInt($('sim-retire')?.value || AppConfig.defaultForecast.retirementAge, 10)),
            expectedGrowth: safe(parseFloat($('sim-growth')?.value || AppConfig.defaultForecast.expectedGrowth)),
            newLoanCommitment: safe(parseFloat($('sim-debt')?.value || AppConfig.defaultForecast.newLoanCommitment)),
            projectionYears: Math.max(1, parseInt($('proj-years')?.value || AppConfig.defaultForecast.projectionYears, 10)),
            lifeExpectancy: Math.max(40, parseInt($('sim-life-expectancy')?.value || AppConfig.defaultForecast.lifeExpectancy, 10)),
            retirementMonthlySpend: safe(parseFloat($('sim-retirement-spend')?.value || AppConfig.defaultForecast.retirementMonthlySpend)),
            retirementMode: $('sim-retirement-mode')?.value || AppConfig.defaultForecast.retirementMode
        };
        Store.data.forecast = { ...AppConfig.defaultForecast, ...next };
        Store.saveLocal(false);
        set('proj-years-val', `${next.projectionYears}Y`);
        return Store.data.forecast;
    },

    getMetrics() {
        const actualCashFlow = Payroll.getSummary('actual');
        const projectionCashFlow = Payroll.getSummary('projection');
        const totalAssets = Store.data.assets.reduce((sum, item) => sum + safe(parseFloat(item.amount)), 0);
        const totalLiabilities = Store.data.liabilities.reduce((sum, item) => sum + safe(parseFloat(item.amount)), 0);
        const totalLoanPayments = Store.data.liabilities.reduce((sum, item) => sum + safe(parseFloat(item.repayment)), 0);
        const cashSections = actualCashFlow.sectionTotals;
        const statutory = cashSections.deductions || 0;
        const lifestyle = (cashSections.bills || 0) + (cashSections.subscriptions || 0) + (cashSections.contributions || 0) + (cashSections.expenses || 0) + (cashSections.other || 0) + (cashSections.investments || 0);
        const income = actualCashFlow.income;
        const takeHome = actualCashFlow.takeHome;
        const surplus = actualCashFlow.balance;
        const netWorth = totalAssets - totalLiabilities;
        const liquid = Store.data.assets
            .filter((item) => AppConfig.liquidCategories.includes(item.category))
            .reduce((sum, item) => sum + safe(parseFloat(item.amount)), 0);
        const safetyMonths = actualCashFlow.outflows > 0 ? liquid / actualCashFlow.outflows : 0;
        const savingsRate = takeHome > 0 ? (surplus / takeHome) * 100 : 0;
        const debtRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;
        const forecast = this.getForecastState();

        return {
            income,
            takeHome,
            statutory,
            lifestyle,
            surplus,
            netWorth,
            liquid,
            safetyMonths,
            savingsRate,
            debtRatio,
            totalAssets,
            totalLiabilities,
            totalLoanPayments,
            projectionCashFlow,
            actualCashFlow,
            forecast
        };
    },

    getCollectionView(type) {
        const items = Store.data[Store.getCollectionKey(type)] || [];
        const search = ($(`${type}-search`)?.value || '').trim().toLowerCase();
        const category = $(`${type}-filter-category`)?.value || '';
        const sort = $(`${type}-sort`)?.value || 'amount-desc';
        const rows = items
            .map((item, index) => ({ ...item, _index: index }))
            .filter((item) => {
                const matchesSearch = !search
                    || String(item.name || '').toLowerCase().includes(search)
                    || String(item.category || '').toLowerCase().includes(search);
                const matchesCategory = !category || item.category === category;
                return matchesSearch && matchesCategory;
            });

        const sorters = {
            'amount-desc': (a, b) => safe(parseFloat(b.amount)) - safe(parseFloat(a.amount)),
            'amount-asc': (a, b) => safe(parseFloat(a.amount)) - safe(parseFloat(b.amount)),
            'yield-desc': (a, b) => safe(parseFloat(b.yield)) - safe(parseFloat(a.yield)),
            'repayment-desc': (a, b) => safe(parseFloat(b.repayment)) - safe(parseFloat(a.repayment)),
            'interest-desc': (a, b) => safe(parseFloat(b.interest)) - safe(parseFloat(a.interest)),
            'name-asc': (a, b) => String(a.name || '').localeCompare(String(b.name || ''))
        };

        return rows.sort(sorters[sort] || sorters['amount-desc']);
    },

    calcDebtFreeYears() {
        if (!Store.data.liabilities.length) return null;
        let maxMonths = 0;
        Store.data.liabilities.forEach((item) => {
            let balance = safe(parseFloat(item.amount));
            const payment = safe(parseFloat(item.repayment));
            const monthlyRate = safe(parseFloat(item.interest)) / 100 / 12;
            if (balance <= 0 || payment <= 0 || balance * monthlyRate >= payment) return;
            let months = 0;
            while (balance > 0.01 && months < 600) {
                balance = balance * (1 + monthlyRate) - payment;
                months += 1;
            }
            maxMonths = Math.max(maxMonths, months);
        });
        return maxMonths ? (maxMonths / 12).toFixed(1) : null;
    },

    calcEnd(balanceValue, rateValue, paymentValue) {
        let balance = safe(parseFloat(balanceValue));
        const payment = safe(parseFloat(paymentValue));
        const monthlyRate = safe(parseFloat(rateValue)) / 100 / 12;
        if (balance <= 0) return 'Paid Off';
        if (payment <= 0 || balance * monthlyRate >= payment) return 'Increase payment';
        let months = 0;
        while (balance > 0.01 && months < 600) {
            balance = balance * (1 + monthlyRate) - payment;
            months += 1;
        }
        const date = new Date();
        date.setMonth(date.getMonth() + months);
        return date.toLocaleDateString('en-MY', { month: 'short', year: 'numeric' });
    },

    getMonthlyFlowPlan(mode = 'actual') {
        const investmentFlows = Payroll.getLinkedFlows(mode, ['investment', 'saving']);
        const financingFlows = Payroll.getLinkedFlows(mode, ['financing']);
        return { investmentFlows, financingFlows };
    },

    applyMonthlyFlowPlan(assets, liabilities, mode = 'actual') {
        const { investmentFlows, financingFlows } = this.getMonthlyFlowPlan(mode);

        investmentFlows.forEach((flow) => {
            const asset = assets.find((item) => item.name === flow.linkTarget);
            if (asset) asset.amount += safe(flow.monthly);
        });

        financingFlows.forEach((flow) => {
            const liability = liabilities.find((item) => item.name === flow.linkTarget);
            if (liability) liability.amount = Math.max(0, liability.amount - safe(flow.monthly));
        });
    },

    renderSummary(metrics) {
        set('dash-networth', fmt(metrics.netWorth));
        set('dash-takehome', fmt(metrics.takeHome));
        set('dash-surplus', fmt(metrics.surplus));
        set('dash-debtfree', this.calcDebtFreeYears() ? `${this.calcDebtFreeYears()} Years` : 'N/A');
        set('dash-savings-rate', safe(metrics.savingsRate).toFixed(1) + '%');
        set('hero-runway', safe(metrics.safetyMonths).toFixed(1) + ' mo');
        set('hero-savings', safe(metrics.savingsRate).toFixed(1) + '%');
        set('hero-trend', metrics.netWorth > 0 ? 'Growing' : 'Starting');

        const story = $('dashboard-story');
        if (story) {
            if (metrics.surplus < 0) {
                story.innerText = 'Actual monthly spending is above income. Focus on reducing flexible outflows or revisiting major commitments.';
            } else if (metrics.safetyMonths < 3) {
                story.innerText = 'You are positive on balance, but cash runway is still thin. Strengthening liquid reserves should come first.';
            } else {
                story.innerText = 'Your actual monthly balance is positive and the plan can now support longer-term wealth building, retirement drawdown, and scenario forecasting.';
            }
        }

        const bar = $('savings-bar');
        if (bar) {
            const width = Math.max(0, Math.min(100, metrics.savingsRate));
            bar.style.width = width + '%';
            bar.style.background = width >= 20 ? '#10b981' : width >= 10 ? '#f59e0b' : '#f43f5e';
        }
    },

    renderInsights(metrics) {
        const assetTotals = Store.data.assets.reduce((acc, item) => {
            acc[item.category] = (acc[item.category] || 0) + safe(parseFloat(item.amount));
            return acc;
        }, {});
        const topAsset = Object.entries(assetTotals).sort((a, b) => b[1] - a[1])[0];
        set('insight-asset-mix', topAsset ? `${topAsset[0]} (${pct(topAsset[1], metrics.totalAssets)})` : 'No asset mix yet');
        set(
            'insight-asset-copy',
            topAsset
                ? `Most of your balance sheet currently sits in ${topAsset[0]}.`
                : 'Add assets to see where your money is concentrated.'
        );

        if (metrics.surplus < 0) {
            set('insight-priority-title', 'Fix the monthly deficit');
            set('insight-priority-copy', 'Actual spending and commitments are higher than income. Bring the red areas down before new investing.');
            $('insight-priority-badge').innerText = 'Urgent';
        } else if (metrics.safetyMonths < 3) {
            set('insight-priority-title', 'Grow your cash runway');
            set('insight-priority-copy', 'Your plan has a positive balance, but the emergency buffer still needs work.');
            $('insight-priority-badge').innerText = 'Attention';
        } else {
            set('insight-priority-title', 'Compound the monthly balance');
            set('insight-priority-copy', 'You have room to improve investing, debt acceleration, and long-term scenario planning.');
            $('insight-priority-badge').innerText = 'Stable';
        }

        if (!Store.data.liabilities.length) {
            set('insight-debt-health', 'No liabilities recorded');
            set('insight-debt-copy', 'Add debts to forecast payoff dates and affordability pressure.');
        } else if (metrics.totalLoanPayments > metrics.takeHome * 0.35) {
            set('insight-debt-health', 'Debt pressure is elevated');
            set('insight-debt-copy', 'Debt service is taking a heavy share of take-home income. Prioritize faster reduction on expensive balances.');
        } else {
            set('insight-debt-health', 'Debt pressure is manageable');
            set('insight-debt-copy', 'Repayment load is currently manageable relative to take-home income.');
        }
    },

    renderLists(metrics) {
        const assetsEl = $('list-assets');
        const liabilitiesEl = $('list-liabilities');
        const assets = this.getCollectionView('asset');
        const liabilities = this.getCollectionView('liability');

        if (assetsEl) {
            assetsEl.innerHTML = assets.length
                ? assets.map((item) => `
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="px-8 py-6 text-slate-900 font-bold">${escapeHtml(item.name || '—')}</td>
                        <td class="px-8 py-6"><span class="px-3 py-1 bg-slate-100 rounded-xl text-[10px] font-black uppercase">${escapeHtml(item.category || '—')}</span></td>
                        <td class="px-8 py-6 text-center text-slate-500 font-bold">${safe(parseFloat(item.yield)).toFixed(2)}%</td>
                        <td class="px-8 py-6 text-right font-black text-lg text-emerald-600">${fmt(item.amount)}</td>
                        <td class="px-8 py-6 text-right whitespace-nowrap">
                            <button onclick="UI.openModal('asset', ${item._index})" class="text-blue-600 hover:text-blue-800 mr-4 text-xs font-black uppercase">Edit</button>
                            <button onclick="UI.remove('asset', ${item._index})" class="text-rose-500 hover:text-rose-700 text-xs font-black uppercase">Remove</button>
                        </td>
                    </tr>
                `).join('')
                : '<tr><td colspan="5" class="empty-state"><strong>No assets loaded</strong>Sync the folder or add assets manually to populate this table.</td></tr>';
        }

        if (liabilitiesEl) {
            liabilitiesEl.innerHTML = liabilities.length
                ? liabilities.map((item) => `
                    <tr class="hover:bg-slate-50 transition-colors">
                        <td class="px-8 py-6 text-slate-900 font-bold">${escapeHtml(item.name || '—')}</td>
                        <td class="px-8 py-6"><span class="px-3 py-1 bg-rose-50 rounded-xl text-[10px] font-black uppercase text-rose-600">${escapeHtml(item.category || '—')}</span></td>
                        <td class="px-8 py-6 text-center font-bold text-slate-500">${safe(parseFloat(item.interest)).toFixed(2)}%</td>
                        <td class="px-8 py-6 text-right font-bold text-slate-800">${fmt(item.repayment)}</td>
                        <td class="px-8 py-6 text-right font-black text-lg text-rose-600">${fmt(item.amount)}</td>
                        <td class="px-8 py-6 text-center text-slate-400 font-bold text-sm">${this.calcEnd(item.amount, item.interest, item.repayment)}</td>
                        <td class="px-8 py-6 text-right whitespace-nowrap">
                            <button onclick="UI.openModal('liability', ${item._index})" class="text-blue-600 hover:text-blue-800 mr-4 text-xs font-black uppercase">Edit</button>
                            <button onclick="UI.remove('liability', ${item._index})" class="text-rose-500 hover:text-rose-700 text-xs font-black uppercase">Remove</button>
                        </td>
                    </tr>
                `).join('')
                : '<tr><td colspan="7" class="empty-state"><strong>No liabilities loaded</strong>Sync the folder or add liabilities manually to populate this table.</td></tr>';
        }

        set('assets-total', fmt(metrics.totalAssets));
        set('liabilities-total', fmt(metrics.totalLiabilities));
    },

    renderDonut(key, canvasId, values, labels, colors, listId) {
        const canvas = $(canvasId);
        if (!canvas) return;
        if (this.charts[key]) this.charts[key].destroy();
        const total = values.reduce((sum, value) => sum + value, 0);
        this.charts[key] = new Chart(canvas, {
            type: 'doughnut',
            data: { labels, datasets: [{ data: values, backgroundColor: colors, borderWidth: 0, hoverOffset: 8 }] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => ` ${fmt(ctx.raw)} (${total > 0 ? (ctx.raw / total * 100).toFixed(1) : 0}%)`
                        }
                    }
                }
            }
        });

        const list = $(listId);
        if (list) {
            list.innerHTML = labels.map((label, index) => `
                <div class="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <span class="text-[10px] font-black text-slate-400 uppercase flex items-center gap-2">
                        <span class="w-2 h-2 rounded-full flex-shrink-0" style="background:${colors[index]}"></span>${escapeHtml(label)}
                    </span>
                    <span class="font-black text-slate-800 text-sm">${fmt(values[index])}</span>
                </div>
            `).join('');
        }
    },

    renderCharts(metrics) {
        const forecast = metrics.forecast;
        const years = Math.max(1, safe(parseInt(forecast.projectionYears, 10)));

        this.renderDonut(
            'assetsLiabilities',
            'dash-assets-liabilities-chart',
            [metrics.totalAssets, metrics.totalLiabilities],
            ['Assets', 'Liabilities'],
            ['#10b981', '#f43f5e'],
            'dash-assets-liabilities-list'
        );

        const assetCategoryTotals = Store.data.assets.reduce((acc, item) => {
            const category = item.category || 'Uncategorized';
            acc[category] = (acc[category] || 0) + safe(parseFloat(item.amount));
            return acc;
        }, {});
        const assetCategoryEntries = Object.entries(assetCategoryTotals)
            .filter(([, amount]) => amount > 0)
            .sort((a, b) => b[1] - a[1]);
        const assetCategoryColors = ['#06b6d4', '#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#f43f5e', '#14b8a6', '#64748b', '#84cc16', '#ec4899'];
        this.renderDonut(
            'assetCategory',
            'dash-asset-category-chart',
            assetCategoryEntries.map(([, amount]) => amount),
            assetCategoryEntries.map(([category]) => category),
            assetCategoryEntries.map((_, index) => assetCategoryColors[index % assetCategoryColors.length]),
            'dash-asset-category-list'
        );

        const cashTagTotals = metrics.actualCashFlow.tagTotals || {};
        this.renderDonut(
            'cashflowAllocation',
            'dash-payroll-allocation-chart',
            [
                cashTagTotals.expense || 0,
                cashTagTotals.saving || 0,
                cashTagTotals.investment || 0,
                cashTagTotals.financing || 0,
                Math.max(0, cashTagTotals.income || 0)
            ],
            ['Expenses', 'Saving', 'Investment', 'Financing', 'Income'],
            ['#64748b', '#14b8a6', '#3b82f6', '#ef4444', '#10b981'],
            'dash-payroll-allocation-list'
        );

        const labels = [];
        const assetPoints = [];
        const debtPoints = [];
        const netPoints = [];
        let assets = Store.data.assets.map((item) => ({ ...item, amount: safe(parseFloat(item.amount)) }));
        let liabilities = Store.data.liabilities.map((item) => ({ ...item, amount: safe(parseFloat(item.amount)) }));

        for (let year = 0; year <= years; year += 1) {
            labels.push(year === 0 ? 'Now' : `${year}Y`);
            const assetTotal = assets.reduce((sum, item) => sum + safe(item.amount), 0);
            const debtTotal = liabilities.reduce((sum, item) => sum + safe(item.amount), 0);
            assetPoints.push(assetTotal);
            debtPoints.push(debtTotal);
            netPoints.push(assetTotal - debtTotal);

            for (let month = 0; month < 12; month += 1) {
                const monthlySurplus = safe(metrics.actualCashFlow.balance);
                const liquidTargets = assets.filter((item) => AppConfig.surplusCategories.includes(item.category));
                const liquidCount = liquidTargets.length || 1;

                assets.forEach((item) => {
                    item.amount = safe(item.amount) * (1 + safe(parseFloat(item.yield)) / 100 / 12);
                    if (item.category === 'EPF / KWSP') {
                        const employerContribution = safe(Store.data.cash.salary) * safe(Store.data.cash.employer_rate) / 100;
                        item.amount += safe(Store.data.cash.epf) + employerContribution;
                    }
                });

                this.applyMonthlyFlowPlan(assets, liabilities, 'actual');

                if (monthlySurplus > 0) {
                    liquidTargets.forEach((item) => {
                        item.amount += monthlySurplus / liquidCount;
                    });
                }

                liabilities.forEach((item) => {
                    item.amount = Math.max(0, safe(item.amount) * (1 + safe(parseFloat(item.interest)) / 100 / 12) - safe(parseFloat(item.repayment)));
                });
            }
        }

        const canvas = $('dash-chart-line');
        if (canvas) {
            if (this.charts.trajectory) this.charts.trajectory.destroy();
            this.charts.trajectory = new Chart(canvas, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        { label: 'Assets', data: assetPoints, borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.08)', fill: true, tension: 0.4, borderWidth: 3, pointRadius: 3 },
                        { label: 'Liabilities', data: debtPoints, borderColor: '#f43f5e', borderDash: [8, 4], tension: 0.4, borderWidth: 2, pointRadius: 3 },
                        { label: 'Net Worth', data: netPoints, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.05)', fill: true, tension: 0.4, borderWidth: 3, pointRadius: 3 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: { legend: { labels: { font: { weight: 'bold', size: 11 } } } },
                    scales: {
                        y: { ticks: { callback: (value) => fmtK(value), font: { weight: 'bold' } }, grid: { color: '#f1f5f9' } },
                        x: { ticks: { font: { weight: 'bold' } }, grid: { display: false } }
                    }
                }
            });
        }

        const fullCanvas = $('chart-proj-full');
        if (fullCanvas) {
            if (this.charts.forecast) this.charts.forecast.destroy();
            this.charts.forecast = new Chart(fullCanvas, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        { label: 'Forecast Assets', data: assetPoints, borderColor: '#0ea5e9', fill: false, tension: 0.35, borderWidth: 3 },
                        { label: 'Forecast Liabilities', data: debtPoints, borderColor: '#e11d48', fill: false, tension: 0.35, borderWidth: 3 },
                        { label: 'Forecast Net Worth', data: netPoints, borderColor: '#16a34a', backgroundColor: 'rgba(22,163,74,0.08)', fill: true, tension: 0.35, borderWidth: 3 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    scales: {
                        y: { ticks: { callback: (value) => fmtK(value) } },
                        x: { grid: { display: false } }
                    }
                }
            });
        }
    },

    runSimulators(metrics) {
        const forecast = metrics.forecast;
        const age = safe(parseInt(forecast.currentAge, 10));
        const retireAge = safe(parseInt(forecast.retirementAge, 10));
        const growth = safe(parseFloat(forecast.expectedGrowth));
        const newDebt = safe(parseFloat(forecast.newLoanCommitment));
        const years = Math.max(0, retireAge - age);

        if (years > 0) {
            set('res-retire', fmt(Forecast.scenarioFutureValue(metrics.netWorth, metrics.surplus, years, growth)));
        } else {
            set('res-retire', 'Target age must be later');
        }

        const remaining = metrics.surplus - newDebt;
        const risk = remaining < 0 ? 'Critical' : remaining < metrics.surplus * 0.6 ? 'Caution' : 'Comfortable';
        const color = remaining < 0 ? '#f43f5e' : remaining < metrics.surplus * 0.6 ? '#f59e0b' : '#10b981';
        const debtBox = $('res-debt');
        if (debtBox) {
            debtBox.innerHTML = `
                <div class="p-6 bg-white rounded-[1.5rem] border-2 border-slate-100 shadow-sm space-y-3">
                    <p class="label-pro">Affordability Assessment</p>
                    <p class="font-black text-3xl tracking-tighter" style="color:${color}">${risk}</p>
                    <p class="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Surplus after new loan: ${fmt(remaining)}</p>
                </div>
            `;
        }

        set('hi-debtratio', safe(metrics.debtRatio).toFixed(1) + '%');
        set('hi-liquid', fmt(metrics.liquid));
        set('hi-zakat', fmt(metrics.netWorth > 25000 ? metrics.netWorth * 0.025 : 0));
        set('hi-safety', safe(metrics.safetyMonths).toFixed(1));

        Forecast.renderScenarioCards(metrics);
        Forecast.renderComparison(metrics);
        Forecast.renderRetirementDrawdown(metrics);
    },

    run() {
        this.syncForecastInputs();
        const metrics = this.getMetrics();
        Payroll.renderPlanner();
        Payroll.renderBreakdown();
        this.renderSummary(metrics);
        this.renderInsights(metrics);
        this.renderLists(metrics);
        this.renderCharts(metrics);
        this.runSimulators(metrics);
    }
};

window.Core = Core;
