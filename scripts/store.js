const Store = {
    data: {
        assets: [],
        liabilities: [],
        cash: { ...AppConfig.defaultCash },
        payrollSections: [],
        forecast: { ...AppConfig.defaultForecast }
    },
    handles: { root: null },
    lastSavedAt: new Date(),

    init() {
        try {
            const local = localStorage.getItem(AppConfig.storageKey);
            if (local) {
                const parsed = JSON.parse(local);
                this.data.cash = { ...AppConfig.defaultCash, ...(parsed.cash || {}) };
                this.data.assets = Array.isArray(parsed.assets) ? parsed.assets : [];
                this.data.liabilities = Array.isArray(parsed.liabilities) ? parsed.liabilities : [];
                this.data.payrollSections = Array.isArray(parsed.payrollSections) ? parsed.payrollSections : [];
                this.data.forecast = { ...AppConfig.defaultForecast, ...(parsed.forecast || {}) };
            }
        } catch (error) {
            console.warn('Could not load saved data:', error);
        }
        if (!Array.isArray(this.data.payrollSections) || !this.data.payrollSections.length) {
            this.data.payrollSections = Payroll.createDefaultSections(this.data.cash);
        }
        this.saveLocal(false);
    },

    async bootstrapFromBundledFiles() {
        const shouldBootstrap = !this.data.assets.length && !this.data.liabilities.length;
        if (!shouldBootstrap) return;
        await this.reloadBundledData(false);
    },

    async reloadBundledData(showToast = true) {
        const loadJson = async (path) => {
            const response = await fetch(path, { cache: 'no-store' });
            if (!response.ok) throw new Error(`Could not load ${path}`);
            return response.json();
        };

        try {
            const [assets, liabilities, cash] = await Promise.all([
                loadJson('assets.json'),
                loadJson('liabilities.json'),
                loadJson('cashflow.json')
            ]);
            const payroll = await loadJson('payroll.json').catch(() => null);
            const forecast = await loadJson('forecast.json').catch(() => null);

            if (Array.isArray(assets)) this.data.assets = assets;
            if (Array.isArray(liabilities)) this.data.liabilities = liabilities;
            if (cash && typeof cash === 'object') this.data.cash = { ...AppConfig.defaultCash, ...cash };
            if (Array.isArray(payroll)) this.data.payrollSections = payroll;
            if (forecast && typeof forecast === 'object') this.data.forecast = { ...AppConfig.defaultForecast, ...forecast };

            Payroll.ensureData();

            this.saveLocal(false);
            if (showToast) toast('Bundled JSON reloaded successfully.', 'success');
            return true;
        } catch (error) {
            console.warn('Bundled JSON bootstrap skipped:', error.message);
            if (showToast) errorToast('Bundled JSON reload failed.', error);
            return false;
        }
    },

    saveLocal(showToastOnFailure = true) {
        try {
            localStorage.setItem(AppConfig.storageKey, JSON.stringify(this.data));
            this.lastSavedAt = new Date();
            this.updateSaveBadge();
        } catch (error) {
            if (showToastOnFailure) toast('Storage full, data may not persist.', 'error');
        }
    },

    updateSaveBadge() {
        const saveBadge = $('last-saved');
        if (saveBadge) saveBadge.innerText = relativeTime(this.lastSavedAt);
    },

    getCollectionKey(type) {
        return type === 'liability' ? 'liabilities' : type === 'asset' ? 'assets' : `${type}s`;
    },

    getActivePage() {
        const active = document.querySelector('.page.active');
        return active?.id?.replace('page-', '') || (window.location.hash || '#dashboard').replace('#', '') || 'dashboard';
    },

    mergeImportedData(payload) {
        this.data = {
            assets: Array.isArray(payload.assets) ? payload.assets : [],
            liabilities: Array.isArray(payload.liabilities) ? payload.liabilities : [],
            cash: { ...AppConfig.defaultCash, ...(payload.cash || {}) },
            payrollSections: Array.isArray(payload.payrollSections) ? payload.payrollSections : Payroll.createDefaultSections(payload.cash || AppConfig.defaultCash),
            forecast: { ...AppConfig.defaultForecast, ...(payload.forecast || {}) }
        };
    },

    mergePageImport(parsed) {
        const activePage = this.getActivePage();

        if (Array.isArray(parsed) && activePage === 'assets') {
            this.data.assets = parsed;
            return 'Assets imported successfully.';
        }

        if (Array.isArray(parsed) && activePage === 'liabilities') {
            this.data.liabilities = parsed;
            return 'Liabilities imported successfully.';
        }

        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const hasFullExportShape = 'assets' in parsed || 'liabilities' in parsed || 'cash' in parsed || 'payrollSections' in parsed || 'forecast' in parsed;
            if (hasFullExportShape) {
                this.mergeImportedData(parsed);
                return 'Data imported successfully.';
            }

            const looksLikeCashflow = ['salary', 'bonus', 'tax', 'epf', 'socso', 'eis', 'zakat', 'bills', 'misc'].some((key) => key in parsed);
            if (looksLikeCashflow) {
                this.data.cash = { ...AppConfig.defaultCash, ...parsed };
                this.data.payrollSections = Payroll.createDefaultSections(this.data.cash);
                return 'Cashflow imported successfully.';
            }

            const looksLikeForecast = ['currentAge', 'retirementAge', 'expectedGrowth', 'projectionYears', 'lifeExpectancy', 'retirementMonthlySpend'].some((key) => key in parsed);
            if (looksLikeForecast) {
                this.data.forecast = { ...AppConfig.defaultForecast, ...parsed };
                return 'Forecast settings imported successfully.';
            }
        }

        throw new Error('Unsupported JSON shape');
    },

    async linkFolder() {
        if (!window.showDirectoryPicker) {
            errorToast('File System API not supported in this browser. Use Chrome or Edge.');
            return;
        }
        try {
            this.handles.root = await window.showDirectoryPicker({ mode: 'readwrite' });
            set('sync-status', 'FOLDER LINKED');
            await this.syncPull();
            toast('Folder linked successfully.', 'success');
        } catch (error) {
            if (error.name !== 'AbortError') errorToast('Could not link folder.', error);
        }
    },

    async syncPush() {
        if (!this.handles.root) {
            throw new Error('Please link a folder first before saving to JSON files.');
        }

        const writeFile = async (name, data) => {
            const handle = await this.handles.root.getFileHandle(name, { create: true });
            const writer = await handle.createWritable();
            await writer.write(JSON.stringify(data, null, 2));
            await writer.close();
        };

        await writeFile('assets.json', this.data.assets);
        await writeFile('liabilities.json', this.data.liabilities);
        await writeFile('cashflow.json', this.data.cash);
        await writeFile('payroll.json', this.data.payrollSections);
        await writeFile('forecast.json', this.data.forecast);
        this.saveLocal(false);
        return true;
    },

    async saveChanges(label = 'Changes') {
        this.saveLocal(false);
        try {
            await this.syncPush();
            set('sync-status', 'FOLDER SAVED');
            toast(`${label} saved to JSON files.`, 'success');
            return true;
        } catch (error) {
            errorToast(`Could not save ${label.toLowerCase()} to JSON files.`, error);
            return false;
        }
    },

    async syncPull() {
        if (!this.handles.root) {
            toast('Please link a folder first.', 'info');
            return;
        }

        try {
            const readFile = async (name) => {
                const handle = await this.handles.root.getFileHandle(name);
                const text = await (await handle.getFile()).text();
                return JSON.parse(text);
            };
            const readOptionalFile = async (name) => {
                try {
                    return await readFile(name);
                } catch (error) {
                    return null;
                }
            };

            this.data.assets = await readFile('assets.json');
            this.data.liabilities = await readFile('liabilities.json');
            this.data.cash = { ...AppConfig.defaultCash, ...(await readFile('cashflow.json')) };
            const payrollData = await readOptionalFile('payroll.json');
            const forecastData = await readOptionalFile('forecast.json');
            this.data.payrollSections = Array.isArray(payrollData) ? payrollData : Payroll.createDefaultSections(this.data.cash);
            this.data.forecast = { ...AppConfig.defaultForecast, ...(forecastData || {}) };
            this.saveLocal(false);
            set('sync-status', 'FOLDER SYNCED');
            Core.refreshInputs();
            Core.run();
            toast('Data pulled from JSON files.', 'success');
        } catch (error) {
            errorToast('Pull failed.', error);
        }
    },

    exportData() {
        const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `bukukira_export_${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        toast('Data exported as JSON.', 'success');
    },

    importData() {
        const input = $('import-file');
        if (!input) return;
        input.value = '';
        input.click();
    },

    async handleImport(event) {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
            const parsed = JSON.parse(await file.text());
            const message = this.mergePageImport(parsed);
            this.saveLocal(false);
            Core.refreshInputs();
            Core.run();
            toast(message, 'success');
        } catch (error) {
            errorToast('Import failed: unsupported or invalid JSON format.', error);
        }
    },

    clearAll() {
        if (!confirm('Reset ALL data? This cannot be undone.')) return;
        this.data = {
            assets: [],
            liabilities: [],
            cash: { ...AppConfig.defaultCash },
            payrollSections: Payroll.createDefaultSections(AppConfig.defaultCash),
            forecast: { ...AppConfig.defaultForecast }
        };
        this.saveLocal(false);
        Core.refreshInputs();
        Core.run();
        toast('All data cleared.', 'info');
    }
};

window.Store = Store;
