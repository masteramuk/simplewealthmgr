const Payroll = {
    ensureData() {
        if (!Array.isArray(Store.data.payrollSections) || !Store.data.payrollSections.length) {
            Store.data.payrollSections = this.createDefaultSections(Store.data.cash);
        }
        const existingById = Store.data.payrollSections.reduce((acc, section) => {
            acc[section.id] = section;
            return acc;
        }, {});

        const configuredSections = AppConfig.payrollSections.map((template) => {
            const existing = existingById[template.id] || {
                id: template.id,
                title: template.title,
                code: template.code,
                kind: template.kind,
                rows: template.rows.map((name) => ({ name, projection: 0, actual: 0 }))
            };
            const existingRows = Array.isArray(existing.rows) ? existing.rows : [];
            const existingNames = new Set(existingRows.map((row) => String(row.name || '').toLowerCase()));
            const missingRows = template.rows
                .filter((name) => !existingNames.has(String(name).toLowerCase()))
                .map((name) => ({ name, projection: 0, actual: 0 }));
            return {
                id: template.id,
                title: template.title,
                code: template.code,
                kind: template.kind,
                rows: existingRows.concat(missingRows).map((row) => this.normalizeRow(template, row))
            };
        });
        const customSections = Store.data.payrollSections
            .filter((section) => section.id && !AppConfig.payrollSections.some((template) => template.id === section.id))
            .map((section) => ({
                ...section,
                rows: Array.isArray(section.rows) ? section.rows.map((row) => this.normalizeRow(section, row)) : []
            }));

        Store.data.payrollSections = configuredSections.concat(customSections);
    },

    inferTag(section, rowName = '') {
        const name = String(rowName || '').toLowerCase();
        if (section.kind === 'income') return 'income';
        if (section.id === 'investments') return 'investment';
        if (section.id === 'loans') return 'financing';
        if (section.id === 'deductions') {
            if (name.includes('kwsp') || name.includes('epf')) return 'saving';
            if (name.includes('tabung haji') || name.includes('education savings')) return 'saving';
        }
        return 'expense';
    },

    inferLinkType(tag) {
        if (tag === 'investment' || tag === 'saving') return 'asset';
        if (tag === 'financing') return 'liability';
        return '';
    },

    inferAssetName(rowName = '') {
        const name = String(rowName || '').toLowerCase();
        if (name.includes('kwsp') || name.includes('epf')) return 'EPF / KWSP';
        if (name.includes('tabung haji')) return 'Tabung Haji';
        if (name.includes('education savings')) return rowName;
        if (name.includes('asb') || name.includes('asnb')) return 'ASB';
        return rowName;
    },

    inferAssetCategory(rowName = '', tag = '') {
        const name = String(rowName || '').toLowerCase();
        if (name.includes('kwsp') || name.includes('epf')) return 'EPF / KWSP';
        if (name.includes('tabung haji')) return 'Tabung Haji';
        if (name.includes('asb') || name.includes('asnb')) return 'ASB / ASN';
        if (tag === 'saving') return 'Bank Savings';
        return 'Investment (Stocks/UT)';
    },

    findSuggestedLink(tag, rowName = '') {
        const linkType = this.inferLinkType(tag);
        if (linkType === 'asset') {
            const preferredName = this.inferAssetName(rowName).toLowerCase();
            const exact = Store.data.assets.find((item) => String(item.name || '').toLowerCase() === preferredName);
            if (exact) return exact.name;
            const category = this.inferAssetCategory(rowName, tag);
            const byCategory = Store.data.assets.find((item) => item.category === category);
            return byCategory?.name || '';
        }
        if (linkType === 'liability') {
            const exact = Store.data.liabilities.find((item) => String(item.name || '').toLowerCase() === String(rowName || '').toLowerCase());
            return exact?.name || Store.data.liabilities[0]?.name || '';
        }
        return '';
    },

    normalizeRow(section, row = {}) {
        const name = row.name || '';
        const tag = AppConfig.cashflowTags.includes(row.tag) ? row.tag : this.inferTag(section, name);
        const linkType = row.linkType || this.inferLinkType(tag);
        const linkTarget = row.linkTarget || this.findSuggestedLink(tag, name);
        const frequency = section.id === 'subscriptions' ? (row.frequency === 'yearly' ? 'yearly' : 'monthly') : 'monthly';
        return {
            id: row.id || globalThis.crypto?.randomUUID?.() || `${section.id}-${Date.now()}`,
            name,
            projection: safe(parseFloat(row.projection)),
            actual: safe(parseFloat(row.actual)),
            tag,
            linkType,
            linkTarget,
            frequency
        };
    },

    getRowAmount(row, mode = 'actual', sectionId = '') {
        const amount = safe(parseFloat(row?.[mode]));
        const isYearly = (row?.frequency === 'yearly') && sectionId === 'subscriptions';
        return isYearly ? amount / 12 : amount;
    },

    createDefaultSections(legacyCash = AppConfig.defaultCash) {
        const sections = AppConfig.payrollSections.map((section) => ({
            id: section.id,
            title: section.title,
            code: section.code,
            kind: section.kind,
            rows: section.rows.map((name) => this.normalizeRow(section, {
                id: globalThis.crypto?.randomUUID?.() || `${section.id}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                name,
                projection: 0,
                actual: 0
            }))
        }));

        const setRow = (sectionId, rowName, field, value) => {
            const section = sections.find((entry) => entry.id === sectionId);
            const row = section?.rows.find((entry) => entry.name === rowName);
            if (row) row[field] = safe(Number(value));
        };

        setRow('income', 'Primary Salary', 'projection', legacyCash.salary || 0);
        setRow('income', 'Primary Salary', 'actual', legacyCash.salary || 0);
        setRow('income', 'Bonus / Commission', 'projection', legacyCash.bonus || 0);
        setRow('income', 'Bonus / Commission', 'actual', legacyCash.bonus || 0);
        setRow('deductions', 'EPF / KWSP', 'projection', legacyCash.epf || 0);
        setRow('deductions', 'EPF / KWSP', 'actual', legacyCash.epf || 0);
        setRow('deductions', 'Income Tax / LHDN', 'projection', legacyCash.tax || 0);
        setRow('deductions', 'Income Tax / LHDN', 'actual', legacyCash.tax || 0);
        setRow('deductions', 'Zakat', 'projection', legacyCash.zakat || 0);
        setRow('deductions', 'Zakat', 'actual', legacyCash.zakat || 0);
        setRow('deductions', 'EIS', 'projection', legacyCash.eis || 0);
        setRow('deductions', 'EIS', 'actual', legacyCash.eis || 0);
        setRow('deductions', 'SOCSO / PERKESO', 'projection', legacyCash.socso || 0);
        setRow('deductions', 'SOCSO / PERKESO', 'actual', legacyCash.socso || 0);
        setRow('bills', 'E-wallet Top Up', 'projection', legacyCash.fuel || 0);
        setRow('bills', 'E-wallet Top Up', 'actual', legacyCash.fuel || 0);
        setRow('bills', 'Internet', 'projection', legacyCash.bills || 0);
        setRow('bills', 'Internet', 'actual', legacyCash.bills || 0);
        setRow('deductions', 'Tabung Haji', 'projection', legacyCash.th_self || 0);
        setRow('deductions', 'Tabung Haji', 'actual', legacyCash.th_self || 0);
        setRow('expenses', 'Personal', 'projection', legacyCash.misc || 0);
        setRow('expenses', 'Personal', 'actual', legacyCash.misc || 0);
        setRow('expenses', 'Dining', 'projection', legacyCash.meals || 0);
        setRow('expenses', 'Dining', 'actual', legacyCash.meals || 0);

        return sections;
    },

    resetToTemplate() {
        if (!confirm('Reset cash flow planner to the default template?')) return;
        Store.data.payrollSections = this.createDefaultSections(Store.data.cash);
        this.syncCashFromPlanner();
        Store.saveLocal(false);
        Core.run();
    },

    addRowPrompt(sectionHint = '') {
        const sectionLabel = sectionHint || prompt('Add row to which section? Use: income, deductions, bills, subscriptions, loans, contributions, investments, expenses, other');
        if (!sectionLabel) return;
        const section = Store.data.payrollSections.find((entry) => entry.id === sectionLabel.trim().toLowerCase());
        if (!section) {
            toast('Unknown section. Try one of the listed section ids.', 'error');
            return;
        }
        const name = prompt('New row name');
        if (!name) return;
        section.rows.push(this.normalizeRow(section, {
            id: globalThis.crypto?.randomUUID?.() || `${section.id}-${Date.now()}`,
            name: name.trim(),
            projection: 0,
            actual: 0
        }));
        Store.saveLocal(false);
        Core.run();
    },

    getSection(sectionId) {
        return Store.data.payrollSections.find((section) => section.id === sectionId);
    },

    getAssetOptions() {
        return Store.data.assets.map((item) => item.name).filter(Boolean);
    },

    getLiabilityOptions() {
        return Store.data.liabilities.map((item) => item.name).filter(Boolean);
    },

    createLinkedAsset(row) {
        const assetName = this.inferAssetName(row.name);
        const existing = Store.data.assets.find((item) => String(item.name || '').toLowerCase() === assetName.toLowerCase());
        if (existing) return existing.name;

        const asset = {
            name: assetName,
            category: this.inferAssetCategory(row.name, row.tag),
            yield: row.tag === 'saving' ? 0 : 5,
            amount: 0
        };
        Store.data.assets.push(asset);
        return asset.name;
    },

    updateRow(sectionId, rowId, field, value) {
        const section = this.getSection(sectionId);
        const row = section?.rows.find((entry) => entry.id === rowId);
        if (!row) return;

        if (field === 'name') row.name = value;
        else if (field === 'tag') {
            row.tag = AppConfig.cashflowTags.includes(value) ? value : row.tag;
            row.linkType = this.inferLinkType(row.tag);
            row.linkTarget = row.linkType ? this.findSuggestedLink(row.tag, row.name) : '';
        } else if (field === 'frequency') {
            row.frequency = value === 'yearly' ? 'yearly' : 'monthly';
        } else if (field === 'linkTarget') {
            if (value === '__create_asset__') {
                row.linkType = 'asset';
                row.linkTarget = this.createLinkedAsset(row);
            } else {
                row.linkTarget = value;
            }
        } else if (field === 'linkType') {
            row.linkType = value;
            row.linkTarget = '';
        } else {
            row[field] = safe(parseFloat(value));
        }

        if (field === 'name' && !row.linkTarget && this.inferLinkType(row.tag) === 'asset') {
            row.linkTarget = this.findSuggestedLink(row.tag, row.name);
        }

        this.syncCashFromPlanner();
        Store.saveLocal(false);
        Core.run();
    },

    removeRow(sectionId, rowId) {
        const section = this.getSection(sectionId);
        if (!section) return;
        section.rows = section.rows.filter((entry) => entry.id !== rowId);
        this.syncCashFromPlanner();
        Store.saveLocal(false);
        Core.run();
    },

    getRowsByTag(mode = 'actual') {
        this.ensureData();
        return Store.data.payrollSections.flatMap((section) =>
            section.rows.map((row) => ({
                ...row,
                sectionId: section.id,
                sectionTitle: section.title,
                amount: this.getRowAmount(row, mode, section.id)
            }))
        );
    },

    getTaggedTotals(mode = 'actual') {
        return this.getRowsByTag(mode).reduce((acc, row) => {
            acc[row.tag] = (acc[row.tag] || 0) + row.amount;
            return acc;
        }, {});
    },

    getLinkedFlows(mode = 'actual', tagFilter = []) {
        const accepted = Array.isArray(tagFilter) ? tagFilter : [tagFilter];
        return this.getRowsByTag(mode)
            .filter((row) => accepted.includes(row.tag) && row.linkTarget)
            .map((row) => ({
                ...row,
                monthly: row.amount
            }));
    },

    getSummary(mode = 'actual') {
        this.ensureData();
        const sectionTotals = {};
        let income = 0;
        let outflows = 0;

        Store.data.payrollSections.forEach((section) => {
            const total = section.rows.reduce((sum, row) => sum + this.getRowAmount(row, mode, section.id), 0);
            sectionTotals[section.id] = total;
            if (section.kind === 'income') income += total;
            else outflows += total;
        });

        const deductions = sectionTotals.deductions || 0;
        return {
            income,
            outflows,
            takeHome: income - deductions,
            balance: income - outflows,
            sectionTotals,
            tagTotals: this.getTaggedTotals(mode)
        };
    },

    syncCashFromPlanner() {
        const actual = this.getSummary('actual');
        const find = (sectionId, matcher) => {
            const section = this.getSection(sectionId);
            const row = section?.rows.find((entry) => matcher(String(entry.name || '').toLowerCase()));
            return safe(parseFloat(row?.actual));
        };

        Store.data.cash = {
            ...Store.data.cash,
            salary: find('income', (name) => name.includes('salary')),
            bonus: find('income', (name) => name.includes('bonus') || name.includes('commission')),
            tax: find('deductions', (name) => name.includes('lhdn')),
            epf: find('deductions', (name) => name.includes('kwsp')),
            socso: find('deductions', (name) => name.includes('perkeso')),
            eis: find('deductions', (name) => name === 'eis'),
            zakat: find('deductions', (name) => name.includes('zakat')),
            hrdc: 0,
            meals: find('expenses', (name) => name.includes('dining')),
            fuel: find('bills', (name) => name.includes('e-wallet')),
            th_self: find('deductions', (name) => name.includes('tabung haji')),
            th_kids: 0,
            bills: actual.sectionTotals.bills || 0,
            misc: find('expenses', (name) => name.includes('personal'))
        };
    },

    updateEmployerRate(value) {
        Store.data.cash = {
            ...Store.data.cash,
            employer_rate: safe(parseFloat(value))
        };
        Store.saveLocal(false);
        Core.run();
    },

    renderLinkSelect(sectionId, row) {
        const linkType = this.inferLinkType(row.tag);
        if (!linkType) {
            return '<span class="text-[10px] font-black uppercase tracking-widest text-slate-300">Not linked</span>';
        }

        const options = linkType === 'asset' ? this.getAssetOptions() : this.getLiabilityOptions();
        const extraOption = linkType === 'asset'
            ? '<option value="__create_asset__">+ Create linked asset</option>'
            : '';

        return `
            <select onchange="Payroll.updateRow('${sectionId}', '${row.id}', 'linkTarget', this.value)" class="table-select">
                <option value="">${linkType === 'asset' ? 'Select asset' : 'Select liability'}</option>
                ${options.map((name) => `<option value="${escapeHtml(name)}" ${row.linkTarget === name ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('')}
                ${extraOption}
            </select>
        `;
    },

    renderFrequencySelect(sectionId, row) {
        if (sectionId !== 'subscriptions') {
            return '<span class="text-[10px] font-black uppercase tracking-widest text-slate-300">Monthly</span>';
        }

        return `
            <select onchange="Payroll.updateRow('${sectionId}', '${row.id}', 'frequency', this.value)" class="table-select">
                <option value="monthly" ${row.frequency === 'monthly' ? 'selected' : ''}>Monthly</option>
                <option value="yearly" ${row.frequency === 'yearly' ? 'selected' : ''}>Yearly</option>
            </select>
        `;
    },

    renderPlanner() {
        this.ensureData();
        const body = $('payroll-planner-body');
        if (!body) return;

        body.innerHTML = Store.data.payrollSections.map((section) => {
            const sectionTotalProjection = section.rows.reduce((sum, row) => sum + this.getRowAmount(row, 'projection', section.id), 0);
            const sectionTotalActual = section.rows.reduce((sum, row) => sum + this.getRowAmount(row, 'actual', section.id), 0);

            const rows = section.rows.map((row) => `
                <tr>
                    <td>
                        <input value="${escapeHtml(row.name)}" onchange="Payroll.updateRow('${section.id}', '${row.id}', 'name', this.value)">
                    </td>
                    <td>
                        <input type="number" step="0.01" value="${safe(row.projection)}" onchange="Payroll.updateRow('${section.id}', '${row.id}', 'projection', this.value)">
                    </td>
                    <td>
                        <input type="number" step="0.01" value="${safe(row.actual)}" onchange="Payroll.updateRow('${section.id}', '${row.id}', 'actual', this.value)">
                    </td>
                    <td>${this.renderFrequencySelect(section.id, row)}</td>
                    <td>
                        <select onchange="Payroll.updateRow('${section.id}', '${row.id}', 'tag', this.value)" class="table-select">
                            ${AppConfig.cashflowTags.map((tag) => `<option value="${tag}" ${row.tag === tag ? 'selected' : ''}>${tag}</option>`).join('')}
                        </select>
                    </td>
                    <td>${this.renderLinkSelect(section.id, row)}</td>
                    <td class="text-right">
                        <button onclick="Payroll.removeRow('${section.id}', '${row.id}')" class="text-rose-600 text-xs font-black uppercase">Remove</button>
                    </td>
                </tr>
            `).join('');

            return `
                <tr class="planner-section-row">
                    <td colspan="7">
                        <div class="flex items-center justify-between gap-4">
                            <div>
                                <span class="label-pro mb-0">${escapeHtml(section.code)}</span>
                                <span class="text-lg font-black text-slate-900">${escapeHtml(section.title)}</span>
                            </div>
                            <button onclick="Payroll.addRowPrompt('${section.id}')" class="text-[10px] font-black uppercase tracking-widest text-emerald-700">+ Add row</button>
                        </div>
                    </td>
                </tr>
                ${rows}
                <tr class="planner-total-row">
                    <td>Total ${escapeHtml(section.code)}</td>
                    <td class="text-right">${fmt(sectionTotalProjection)}</td>
                    <td class="text-right">${fmt(sectionTotalActual)}</td>
                    <td colspan="4"></td>
                </tr>
            `;
        }).join('');

        const projection = this.getSummary('projection');
        const actual = this.getSummary('actual');
        set('payroll-projection-income', fmt(projection.income));
        set('payroll-actual-income', fmt(actual.income));
        set('payroll-projection-balance', fmt(projection.balance));
        set('payroll-actual-balance', fmt(actual.balance));
        const employerRateInput = $('employer-kwsp-rate');
        if (employerRateInput) employerRateInput.value = safe(Store.data.cash.employer_rate);
        const salaryActual = this.getSection('income')?.rows.find((entry) => String(entry.name || '').toLowerCase().includes('salary'))?.actual || 0;
        set('employer-kwsp-monthly', fmt(safe(salaryActual) * safe(Store.data.cash.employer_rate) / 100));
    },

    formatVariance(projected, realized) {
        const difference = safe(projected) - safe(realized);
        if (difference > 0) {
            return { className: 'text-emerald-600', text: fmt(difference) };
        }
        if (difference < 0) {
            return { className: 'text-rose-600', text: `-${fmt(Math.abs(difference))}` };
        }
        return { className: 'text-slate-500', text: fmt(0) };
    },

    renderBreakdown() {
        const target = $('payroll-breakdown');
        const variance = $('payroll-variance');
        if (!target || !variance) return;

        const projection = this.getSummary('projection');
        const actual = this.getSummary('actual');
        const rows = AppConfig.payrollSections
            .filter((section) => section.id !== 'income')
            .map((section) => {
                const projected = projection.sectionTotals[section.id] || 0;
                const realized = actual.sectionTotals[section.id] || 0;
                const varianceDisplay = this.formatVariance(projected, realized);
                return `
                    <div class="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div>
                            <p class="text-sm font-black text-slate-900">${escapeHtml(section.title)}</p>
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Projected ${fmt(projected)} / Actual ${fmt(realized)}</p>
                        </div>
                        <p class="text-sm font-black ${varianceDisplay.className}">${varianceDisplay.text}</p>
                    </div>
                `;
            }).join('');

        target.innerHTML = `
            <div class="flex items-center justify-between p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <div>
                    <p class="text-sm font-black text-slate-900">Take-Home After Deductions</p>
                    <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Projection ${fmt(projection.takeHome)} / Actual ${fmt(actual.takeHome)}</p>
                </div>
                <p class="text-lg font-black text-emerald-700">${fmt(actual.takeHome)}</p>
            </div>
            <div class="flex items-center justify-between p-4 bg-blue-50 rounded-2xl border border-blue-100">
                <div>
                    <p class="text-sm font-black text-slate-900">Net Monthly Balance</p>
                    <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Projection ${fmt(projection.balance)} / Actual ${fmt(actual.balance)}</p>
                </div>
                <p class="text-lg font-black ${actual.balance >= 0 ? 'text-blue-700' : 'text-rose-600'}">${fmt(actual.balance)}</p>
            </div>
        `;
        variance.innerHTML = rows;
    }
};

window.Payroll = Payroll;
