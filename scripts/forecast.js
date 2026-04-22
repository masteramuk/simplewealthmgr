const Forecast = {
    scenarioFutureValue(startingNetWorth, monthlyContribution, years, annualGrowth) {
        let value = safe(startingNetWorth);
        const monthlyRate = annualGrowth / 100 / 12;
        for (let month = 0; month < years * 12; month += 1) {
            value = value * (1 + monthlyRate) + safe(monthlyContribution);
        }
        return value;
    },

    simulateDrawdown(startingBalance, monthlySpend, years, annualGrowth) {
        let value = safe(startingBalance);
        const monthlyRate = annualGrowth / 100 / 12;
        let depletedMonth = null;

        for (let month = 1; month <= years * 12; month += 1) {
            value = value * (1 + monthlyRate) - safe(monthlySpend);
            if (value <= 0 && depletedMonth === null) {
                depletedMonth = month;
                value = 0;
                break;
            }
        }

        return {
            endingBalance: Math.max(0, value),
            depletedMonth
        };
    },

    calculateDrawdown(startingBalance, monthlySpend, years, annualGrowth) {
        const base = this.simulateDrawdown(startingBalance, monthlySpend, years, annualGrowth);
        return {
            ...base,
            sustainableMonthlySpend: years > 0
                ? this.findSustainableSpend(startingBalance, years, annualGrowth)
                : 0
        };
    },

    findSustainableSpend(startingBalance, years, annualGrowth) {
        let low = 0;
        let high = Math.max(0, safe(startingBalance) / Math.max(1, years * 12)) * 3;
        let best = 0;

        for (let i = 0; i < 30; i += 1) {
            const mid = (low + high) / 2;
            const result = this.simulateDrawdown(startingBalance, mid, years, annualGrowth);
            if (result.depletedMonth === null) {
                best = mid;
                low = mid;
            } else {
                high = mid;
            }
        }

        return best;
    },

    renderScenarioCards(metrics) {
        const container = $('forecast-scenarios');
        if (!container) return;
        const projection = Payroll.getSummary('projection');
        const actual = Payroll.getSummary('actual');
        const years = Math.max(1, safe(parseInt(metrics.forecast.projectionYears, 10)));
        const scenarios = [
            { name: 'Conservative', growth: Math.max(1, metrics.forecast.expectedGrowth - 2), contribution: Math.max(0, Math.min(actual.balance, projection.balance)) },
            { name: 'Base Case', growth: safe(parseFloat(metrics.forecast.expectedGrowth)), contribution: Math.max(0, actual.balance) },
            { name: 'Stretch', growth: safe(parseFloat(metrics.forecast.expectedGrowth)) + 2, contribution: Math.max(0, Math.max(actual.balance, projection.balance)) }
        ];

        container.innerHTML = scenarios.map((scenario) => `
            <div class="card-pro">
                <p class="label-pro mb-2">${escapeHtml(scenario.name)}</p>
                <p class="text-3xl font-black text-slate-900">${fmt(this.scenarioFutureValue(metrics.netWorth, scenario.contribution, years, scenario.growth))}</p>
                <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-3">${scenario.growth.toFixed(1)}% growth with ${fmt(scenario.contribution)} monthly contribution</p>
            </div>
        `).join('');
    },

    renderComparison(metrics) {
        const container = $('forecast-comparison');
        if (!container) return;
        const projection = Payroll.getSummary('projection');
        const actual = Payroll.getSummary('actual');
        const sustainableSpend = this.calculateDrawdown(
            this.scenarioFutureValue(metrics.netWorth, metrics.surplus, Math.max(0, metrics.forecast.retirementAge - metrics.forecast.currentAge), metrics.forecast.expectedGrowth),
            metrics.forecast.retirementMonthlySpend,
            Math.max(1, metrics.forecast.lifeExpectancy - metrics.forecast.retirementAge),
            metrics.forecast.expectedGrowth
        ).sustainableMonthlySpend;

        const cards = [
            ['Income Variance', actual.income - projection.income],
            ['Outflow Variance', projection.outflows - actual.outflows],
            ['Balance Variance', actual.balance - projection.balance],
            ['Safe Retirement Spend', sustainableSpend]
        ];

        container.innerHTML = cards.map(([label, value]) => `
            <div class="metric-chip">
                <p class="label-pro mb-1">${escapeHtml(label)}</p>
                <p class="text-2xl font-black ${value >= 0 ? 'text-emerald-600' : 'text-rose-600'}">${label === 'Safe Retirement Spend' ? fmt(value) + '/mo' : fmt(value)}</p>
            </div>
        `).join('');
    },

    renderRetirementDrawdown(metrics) {
        const container = $('retirement-drawdown');
        if (!container) return;

        const retireYears = Math.max(0, safe(parseInt(metrics.forecast.retirementAge, 10)) - safe(parseInt(metrics.forecast.currentAge, 10)));
        const retirementBalance = this.scenarioFutureValue(metrics.netWorth, metrics.surplus, retireYears, metrics.forecast.expectedGrowth);
        const retirementYears = Math.max(1, safe(parseInt(metrics.forecast.lifeExpectancy, 10)) - safe(parseInt(metrics.forecast.retirementAge, 10)));
        const drawdown = this.calculateDrawdown(retirementBalance, metrics.forecast.retirementMonthlySpend, retirementYears, metrics.forecast.expectedGrowth);
        const brokeAge = drawdown.depletedMonth === null
            ? null
            : (safe(parseInt(metrics.forecast.retirementAge, 10)) + drawdown.depletedMonth / 12).toFixed(1);
        const mode = metrics.forecast.retirementMode;

        const summary = mode === 'age'
            ? (drawdown.depletedMonth === null
                ? `Funds can last through age ${metrics.forecast.lifeExpectancy}.`
                : `Funds run out around age ${brokeAge}.`)
            : `You can spend about ${fmt(drawdown.sustainableMonthlySpend)} / month to last until age ${metrics.forecast.lifeExpectancy}.`;

        container.innerHTML = `
            <div class="grid grid-cols-1 gap-4 retirement-drawdown-grid">
                <div class="metric-chip retirement-metric-chip">
                    <p class="label-pro mb-1">Retirement Pot</p>
                    <p class="retirement-metric-value text-slate-900">${fmt(retirementBalance)}</p>
                </div>
                <div class="metric-chip retirement-metric-chip">
                    <p class="label-pro mb-1">Target Spend</p>
                    <p class="retirement-metric-value text-blue-700">${fmt(metrics.forecast.retirementMonthlySpend)}/mo</p>
                </div>
                <div class="metric-chip retirement-metric-chip">
                    <p class="label-pro mb-1">Safe Spend</p>
                    <p class="retirement-metric-value text-emerald-700">${fmt(drawdown.sustainableMonthlySpend)}/mo</p>
                </div>
            </div>
            <div class="mt-4 p-6 rounded-[1.75rem] border border-slate-100 bg-slate-50 space-y-3">
                <p class="text-sm font-black text-slate-900">${escapeHtml(summary)}</p>
                <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    ${drawdown.depletedMonth === null ? `Projected ending balance ${fmt(drawdown.endingBalance)} at age ${metrics.forecast.lifeExpectancy}` : `Projected depletion around age ${brokeAge}`}
                </p>
            </div>
        `;
    }
};

window.Forecast = Forecast;
