# Pink Pixel To-Do

![The default view with four example tasks, three completed, and 75% progress](preview.png)

The area outside the notebook is transparent. The four example tasks shown above are included for first launch; your own tasks stay on your device.

**[Try the interactive browser demo](https://vaishnavi-ctrl-jpg.github.io/WIDGETS-/)** to add, check off, and delete tasks before installing. Demo tasks stay in your browser.

## Install on Windows

1. Install [Rainmeter 4.5 or newer](https://www.rainmeter.net/).
2. [Download Pink Pixel To-Do](downloads/Pink-Pixel-Todo.rmskin?raw=true). Open the downloaded **.rmskin** file and click **Install**.
3. Press **Win+D** to see your desktop, then drag the notebook where you want it.
4. If it doesn't appear, open **Manage Rainmeter → Skins → PinkPixelTodo → PinkPixelTodo.ini → Load**.

## Controls

- Click the pink **+** by the progress bar to type a task. Press **Enter** to save or **Esc** to cancel.
- Click the checkbox to complete a task, or click its **×** to delete it.
- Add up to five tasks at a time. A title that won't fit shows **text too long** rather than changing the widget size.
- Hover over the notebook and scroll to resize it, or right-click and choose **Custom skin actions** for one of eight sizes from **60% to 140%**.
- Right-click the widget and choose **Unload skin** to hide it.

## Manual install or update

Copy the [PinkPixelTodo](PinkPixelTodo/) folder into **Documents → Rainmeter → Skins** (or your configured Skins directory). Keep any existing `PinkPixelTodo/@Resources/Tasks.txt`. In **Manage Rainmeter**, click **Refresh all**, select **PinkPixelTodo.ini**, and click **Load**. If the skin is already visible, right-click it and choose **Refresh skin**.

## Files and development

The Rainmeter configuration, Lua behavior, and pixel artwork are in [`PinkPixelTodo/`](PinkPixelTodo/). The browser version is in [`demo.html`](demo.html), and the installer is in [`downloads/`](downloads/). The public preview is published from [`docs/index.html`](../../docs/index.html). From this directory on Linux, run `python tests/verify.py` with Python, Pillow, and liblua5.4 installed to test task rules, local storage, and the eight Rainmeter size configurations.
