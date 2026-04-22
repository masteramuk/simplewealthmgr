const UI = {
    openModal(type, index = null) {
        const isAsset = type === 'asset';
        const categories = isAsset ? AppConfig.assetCategories : AppConfig.liabilityCategories;
        const collectionKey = Store.getCollectionKey(type);
        const item = index !== null ? Store.data[collectionKey][index] : null;

        $('modal-type').value = type;
        $('modal-index').value = index !== null ? index : '';
        $('modal-title').innerText = `${index !== null ? 'Edit' : 'New'} ${isAsset ? 'Asset' : 'Liability'}`;
        $('modal-category').innerHTML = categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');

        $('fields-asset').style.display = isAsset ? 'block' : 'none';
        $('fields-debt').classList.toggle('visible', !isAsset);

        $('modal-name').value = item?.name || '';
        $('modal-category').value = item?.category || categories[0];
        $('modal-amount').value = safe(item?.amount);
        $('modal-yield').value = safe(item?.yield);
        $('modal-interest').value = safe(item?.interest);
        $('modal-repayment').value = safe(item?.repayment);

        $('modal').style.display = 'flex';
    },

    closeModal() {
        $('modal').style.display = 'none';
    },

    save(event) {
        event.preventDefault();
        const type = $('modal-type').value;
        const index = $('modal-index').value;
        const isAsset = type === 'asset';
        const name = $('modal-name').value.trim();

        if (!name) {
            toast('Please enter a name for this entry.', 'error');
            return;
        }

        const item = {
            name,
            category: $('modal-category').value,
            amount: safe(parseFloat($('modal-amount').value))
        };

        if (isAsset) {
            item.yield = safe(parseFloat($('modal-yield').value));
        } else {
            item.interest = safe(parseFloat($('modal-interest').value));
            item.repayment = safe(parseFloat($('modal-repayment').value));
        }

        const collectionKey = Store.getCollectionKey(type);
        if (index !== '') {
            Store.data[collectionKey][parseInt(index, 10)] = item;
        } else {
            Store.data[collectionKey].push(item);
        }

        Store.saveLocal(false);
        this.closeModal();
        Core.run();
        toast(index !== '' ? 'Entry updated.' : 'Entry added.', 'success');
    },

    remove(type, index) {
        if (!confirm('Remove this entry permanently?')) return;
        Store.data[Store.getCollectionKey(type)].splice(index, 1);
        Store.saveLocal(false);
        Core.run();
        toast('Entry removed.', 'info');
    }
};

window.UI = UI;
