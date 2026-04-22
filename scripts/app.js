const Router = {
    go(page) {
        const targetPage = $('page-' + page) ? page : 'dashboard';
        document.querySelectorAll('.page').forEach((section) => section.classList.remove('active'));
        document.querySelectorAll('.nav-btn').forEach((button) => button.classList.remove('active'));
        $('page-' + targetPage)?.classList.add('active');
        $('nav-' + targetPage)?.classList.add('active');
        if (window.location.hash !== `#${targetPage}`) {
            window.location.hash = targetPage;
        }
        Core.run();
    }
};

window.Router = Router;

document.addEventListener('DOMContentLoaded', () => {
    $('modal')?.addEventListener('click', (event) => {
        if (event.target === $('modal')) UI.closeModal();
    });

    $('import-file')?.addEventListener('change', (event) => Store.handleImport(event));

    (async () => {
        await Store.bootstrapFromBundledFiles();
        Core.init();
        const initialPage = (window.location.hash || '#dashboard').replace('#', '');
        Router.go(initialPage);
    })();
});
