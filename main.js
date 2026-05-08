const { app, BrowserWindow } = require('electron');

const path = require('path');

function createWindow(){

    const win = new BrowserWindow({

        width: 1400,

        height: 900,

        minWidth: 1000,

        minHeight: 700,

        autoHideMenuBar: true,

        webPreferences:{

            nodeIntegration:true,
            contextIsolation:false
        }
    });

    win.loadFile(
        path.join(
            __dirname,
            'frontend',
            'index.html'
        )
    );
}

app.whenReady().then(() => {

    createWindow();

});