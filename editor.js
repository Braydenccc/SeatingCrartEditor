// 座位表配置
let seatConfig = {
    groupCount: 4,    // 大组数量
    lineCount: 2,     // 每大组小组数
    seatCount: 8      // 每小组人数
}
let seat_list = []

function initSeatList() {
    seat_list = []
    for (let i = 0; i < seatConfig.groupCount; i++) {
        seat_list.push([]);//大组
        for (let j = 0; j < seatConfig.lineCount; j++) {
            seat_list[i].push([]);//小组
            for (let k = 0; k < seatConfig.seatCount; k++) {
                seat_list[i][j].push(0);//座位状态
            }
        }
    }
}

// 初始化座位表
initSeatList()

document.addEventListener('DOMContentLoaded', function () {
    // 通知系统
    const NotificationSystem = {
        container: null,
        notifications: new Map(),

        init() {
            this.container = document.getElementById('notificationContainer');
            if (!this.container) {
                console.error('Notification container not found');
                return;
            }
        },

        show(message, type = 'info', options = {}) {
            const {
                title = '',
                duration = 4000,
                closable = true,
                progress = true
            } = options;

            const id = 'notification-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);

            // 创建通知元素
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.id = id;

            // 获取图标
            const icon = this.getIcon(type);

            // 创建HTML结构
            notification.innerHTML = `
                <div class="notification-content">
                    <div class="notification-icon">${icon}</div>
                    <div class="notification-text">
                        ${title ? `<div class="notification-title">${title}</div>` : ''}
                        <div class="notification-message">${message}</div>
                    </div>
                </div>
                ${closable ? '<button class="notification-close" type="button">×</button>' : ''}
                ${progress ? '<div class="notification-progress"><div class="notification-progress-bar"></div></div>' : ''}
            `;

            // 添加到容器
            this.container.appendChild(notification);

            // 添加到跟踪Map
            this.notifications.set(id, {
                element: notification,
                timer: null
            });

            // 显示动画
            setTimeout(() => {
                notification.classList.add('show');
            }, 10);

            // 进度条动画
            if (progress && duration > 0) {
                const progressBar = notification.querySelector('.notification-progress-bar');
                if (progressBar) {
                    setTimeout(() => {
                        progressBar.style.transitionDuration = duration + 'ms';
                        progressBar.style.transform = 'translateX(0)';
                    }, 100);
                }
            }

            // 绑定关闭按钮
            if (closable) {
                const closeBtn = notification.querySelector('.notification-close');
                if (closeBtn) {
                    closeBtn.addEventListener('click', () => {
                        this.hide(id);
                    });
                }
            }

            // 自动关闭
            if (duration > 0) {
                const timer = setTimeout(() => {
                    this.hide(id);
                }, duration);

                this.notifications.get(id).timer = timer;
            }

            return id;
        },

        hide(id) {
            const notificationData = this.notifications.get(id);
            if (!notificationData) return;

            const { element, timer } = notificationData;

            // 清除定时器
            if (timer) {
                clearTimeout(timer);
            }

            // 隐藏动画
            element.classList.remove('show');
            element.classList.add('hide');

            // 移除元素
            setTimeout(() => {
                if (element.parentNode) {
                    element.parentNode.removeChild(element);
                }
                this.notifications.delete(id);
            }, 300);
        },

        getIcon(type) {
            const icons = {
                success: '✓',
                error: '✕',
                warning: '⚠',
                info: 'ⓘ'
            };
            return icons[type] || icons.info;
        },

        // 便捷方法
        success(message, options = {}) {
            return this.show(message, 'success', options);
        },

        error(message, options = {}) {
            return this.show(message, 'error', { duration: 6000, ...options });
        },

        warning(message, options = {}) {
            return this.show(message, 'warning', { duration: 5000, ...options });
        },

        info(message, options = {}) {
            return this.show(message, 'info', options);
        },

        // 清除所有通知
        clear() {
            this.notifications.forEach((data, id) => {
                this.hide(id);
            });
        }
    };

    // 初始化通知系统
    NotificationSystem.init();

    // 全局访问
    window.notify = NotificationSystem;

    const state = {
        headers: [],
        peopleById: {},
        order: [],
        selectedId: '',
        swapFirstSeat: null, // 交换功能的第一个座位 {g, l, s}
        correctPositions: new Set(), // 正确位置的人员ID集合
        legendEnabled: true,
        legendMode: 'color', // 默认彩色模式
        legendStyles: {},
        doorPosition: 'left', // 门标记位置：left, right, none
        imageSettings: {
            enableLabels: true,
            attributes: {}, // 动态生成：{ attributeName: { enabled: true, displayText: '', treatSpecialAsYes: false } }
            // 新增功能
            customTitle: {
                enabled: false,
                text: '班座位表'
            },
            legendDisplay: {
                enabled: false
            },
            weekDisplay: {
                enabled: false,
                weekNumber: 1
            }
        }
    }

    function renderSeatTable() {
        const groupList = document.querySelector('.group-list');
        if (!groupList) return;

        groupList.innerHTML = '';
        const fragment = document.createDocumentFragment();

        // 渲染行号
        renderRowNumbers();

        // 渲染组别标注
        renderGroupLabels();

        for (let i = 0; i < seat_list.length; i++) {
            const groupItem = document.createElement('li');
            groupItem.className = 'group';

            for (let j = 0; j < seat_list[i].length; j++) {
                const line = document.createElement('div');
                line.className = 'line';

                for (let k = 0; k < seat_list[i][j].length; k++) {
                    const seatDiv = document.createElement('div');
                    const seatId = seat_list[i][j][k];

                    if (seatId === 'EMPTY') {
                        seatDiv.className = 'seat empty-seat-marked';
                    } else {
                        seatDiv.className = 'seat';
                    }

                    seatDiv.dataset.group = String(i);
                    seatDiv.dataset.line = String(j);
                    seatDiv.dataset.index = String(k);
                    const infoDiv = document.createElement('div');
                    infoDiv.className = 'seat-info';

                    if (seatId === 'EMPTY') {
                        infoDiv.innerHTML = '';
                    } else if (seatId && state.peopleById[seatId]) {
                        renderSeatInfo(infoDiv, state.peopleById[seatId], state.headers);
                        applySeatStyles(seatDiv, state.peopleById[seatId]);
                    } else {
                        renderSeatInfo(infoDiv, null, []);
                    }

                    seatDiv.addEventListener('click', function () {
                        assignSelectedToSeat(i, j, k);
                    });
                    seatDiv.appendChild(infoDiv);
                    line.appendChild(seatDiv);
                }

                groupItem.appendChild(line);
            }

            fragment.appendChild(groupItem);
        }

        groupList.appendChild(fragment);
    }

    // 渲染行号
    function renderRowNumbers() {
        const leftNumbers = document.querySelector('.left-numbers');
        const rightNumbers = document.querySelector('.right-numbers');

        if (!leftNumbers || !rightNumbers) return;

        // 计算最大座位数
        const maxSeats = Math.max(...seat_list.map(group =>
            Math.max(...group.map(line => line.length))
        ));

        // 清空现有行号
        leftNumbers.innerHTML = '';
        rightNumbers.innerHTML = '';

        // 生成行号
        for (let i = maxSeats; i >= 1; i--) {
            const leftNumber = document.createElement('div');
            leftNumber.className = 'row-number';
            leftNumber.textContent = i;
            leftNumbers.appendChild(leftNumber);

            const rightNumber = document.createElement('div');
            rightNumber.className = 'row-number';
            rightNumber.textContent = i;
            rightNumbers.appendChild(rightNumber);
        }
    }

    // 渲染组别标注
    function renderGroupLabels() {
        const groupLabels = document.querySelector('.group-labels');
        if (!groupLabels) return;

        groupLabels.innerHTML = '';

        // 等待DOM更新后再计算宽度
        setTimeout(function () {
            const groupList = document.querySelector('.group-list');
            if (!groupList) return;

            const groups = groupList.querySelectorAll('.group');
            if (groups.length === 0) return;

            // 清空之前的标签
            groupLabels.innerHTML = '';

            // 为每个组创建对应的标签
            for (let i = 0; i < groups.length; i++) {
                const group = groups[i];
                const label = document.createElement('div');
                label.className = 'group-label';
                label.textContent = `第${i + 1}组`;

                // 获取实际的组宽度和位置
                const groupRect = group.getBoundingClientRect();
                const groupListRect = groupList.getBoundingClientRect();
                const relativeLeft = groupRect.left - groupListRect.left;

                // 设置标签的位置和宽度
                label.style.position = 'absolute';
                label.style.left = relativeLeft + 'px';
                label.style.width = groupRect.width + 'px';
                label.style.textAlign = 'center';

                groupLabels.appendChild(label);
            }

            // 设置容器为相对定位
            groupLabels.style.position = 'relative';
            groupLabels.style.height = '20px';
        }, 100);
    }

    // 初始渲染座位表
    renderSeatTable();

    // 设定控件事件监听
    const applyBtn = document.getElementById('applySettings');
    if (applyBtn) {
        applyBtn.addEventListener('click', function () {
            const groupCount = parseInt(document.getElementById('groupCount').value) || 4;
            const lineCount = parseInt(document.getElementById('lineCount').value) || 2;
            const seatCount = parseInt(document.getElementById('seatCount').value) || 8;

            seatConfig.groupCount = groupCount;
            seatConfig.lineCount = lineCount;
            seatConfig.seatCount = seatCount;

            initSeatList();
            renderSeatTable();
            refreshAllSeatHighlights();

            // 延迟重新渲染标注以确保DOM更新完成
            setTimeout(function () {
                renderRowNumbers();
                renderGroupLabels();
            }, 200);
        });
    }

    // 侧边栏控制
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function () {
            sidebar.classList.toggle('open');
            sidebarToggle.classList.toggle('active');
        });
    }

    // 清空座位功能
    const clearSeatsBtn = document.getElementById('clearSeats');
    const confirmClearBtn = document.getElementById('confirmClear');
    if (clearSeatsBtn && confirmClearBtn) {
        clearSeatsBtn.addEventListener('click', function () {
            clearSeatsBtn.style.display = 'none';
            confirmClearBtn.style.display = 'block';
            setTimeout(function () {
                clearSeatsBtn.style.display = 'block';
                confirmClearBtn.style.display = 'none';
            }, 3000);
        });

        confirmClearBtn.addEventListener('click', function () {
            clearAllSeats();
            clearSeatsBtn.style.display = 'block';
            confirmClearBtn.style.display = 'none';
        });
    }

    // 随机排位功能
    const randomAssignBtn = document.getElementById('randomAssign');
    if (randomAssignBtn) {
        randomAssignBtn.addEventListener('click', function () {
            randomAssignSeats();
        });
    }

    // 图例功能控制
    const enableGlobalLegendCheckbox = document.getElementById('enableGlobalLegend');
    if (enableGlobalLegendCheckbox) {
        enableGlobalLegendCheckbox.addEventListener('change', function () {
            state.legendEnabled = this.checked;
            refreshAllSeats();
        });
    }

    // 保存与加载功能
    const saveWorkspaceBtn = document.getElementById('saveWorkspace');
    const loadWorkspaceInput = document.getElementById('loadWorkspace');
    const loadWorkspaceBtn = document.getElementById('loadWorkspaceBtn');

    if (saveWorkspaceBtn) {
        saveWorkspaceBtn.addEventListener('click', function () {
            saveWorkspace();
        });
    }

    if (loadWorkspaceBtn && loadWorkspaceInput) {
        loadWorkspaceBtn.addEventListener('click', function () {
            loadWorkspaceInput.click();
        });

        loadWorkspaceInput.addEventListener('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                loadWorkspace(file);
                e.target.value = ''; // 重置文件输入
            }
        });
    }

    // 导出功能
    // const exportExcelBtn = document.getElementById('exportExcel');
    const exportImageBtn = document.getElementById('exportImage');

    // if (exportExcelBtn) {
    //     exportExcelBtn.addEventListener('click', function () {
    //         exportToExcel();
    //     });
    // }

    if (exportImageBtn) {
        exportImageBtn.addEventListener('click', function () {
            exportToImage();
        });
    }

    // 图例模式切换
    const legendModeSelect = document.getElementById('legendMode');
    const legendModeDescription = document.getElementById('legendModeDescription');

    if (legendModeSelect) {
        legendModeSelect.addEventListener('change', function () {
            state.legendMode = this.value;
            updateLegendModeDescription();
            refreshAllSeats();
        });
    }

    // 门标记位置切换
    const doorPositionSelect = document.getElementById('doorPosition');
    if (doorPositionSelect) {
        doorPositionSelect.addEventListener('change', function () {
            state.doorPosition = this.value;
            updateDoorPosition();
        });
    }

    // 图片设置面板切换
    const imageSettingsBtn = document.getElementById('imageSettings');
    const imageSettingsPanel = document.getElementById('imageSettingsPanel');
    if (imageSettingsBtn && imageSettingsPanel) {
        imageSettingsBtn.addEventListener('click', function () {
            const isVisible = imageSettingsPanel.style.display !== 'none';
            imageSettingsPanel.style.display = isVisible ? 'none' : 'block';
            this.textContent = isVisible ? '图片设置' : '关闭设置';
        });
    }

    // 图片标签总开关
    const enableImageLabelsCheckbox = document.getElementById('enableImageLabels');
    if (enableImageLabelsCheckbox) {
        enableImageLabelsCheckbox.addEventListener('change', function () {
            state.imageSettings.enableLabels = this.checked;
        });
    }

    // 重置图片设置
    const resetImageSettingsBtn = document.getElementById('resetImageSettings');
    if (resetImageSettingsBtn) {
        resetImageSettingsBtn.addEventListener('click', function () {
            resetImageSettings();
        });
    }

    // 自定义主标题设置
    const enableCustomTitleCheckbox = document.getElementById('enableCustomTitle');
    const customTitleTextInput = document.getElementById('customTitleText');
    if (enableCustomTitleCheckbox) {
        enableCustomTitleCheckbox.addEventListener('change', function () {
            state.imageSettings.customTitle.enabled = this.checked;
        });
    }
    if (customTitleTextInput) {
        customTitleTextInput.addEventListener('input', function () {
            state.imageSettings.customTitle.text = this.value;
        });
    }

    // 标签图例显示设置
    const enableLegendDisplayCheckbox = document.getElementById('enableLegendDisplay');
    if (enableLegendDisplayCheckbox) {
        enableLegendDisplayCheckbox.addEventListener('change', function () {
            state.imageSettings.legendDisplay.enabled = this.checked;
        });
    }

    // 启用周显示设置
    const enableWeekDisplayCheckbox = document.getElementById('enableWeekDisplay');
    const weekNumberInput = document.getElementById('weekNumber');
    if (enableWeekDisplayCheckbox) {
        enableWeekDisplayCheckbox.addEventListener('change', function () {
            state.imageSettings.weekDisplay.enabled = this.checked;
        });
    }
    if (weekNumberInput) {
        weekNumberInput.addEventListener('input', function () {
            state.imageSettings.weekDisplay.weekNumber = parseInt(this.value) || 1;
        });
    }

    function updateLegendModeDescription() {
        if (legendModeDescription) {
            if (state.legendMode === 'print') {
                legendModeDescription.innerHTML = '打印模式：使用粗体、斜体、下划线等样式<br />适合黑白打印和导出';
            } else {
                legendModeDescription.innerHTML = '彩色模式：使用色块和边框颜色区分<br />适合电子显示和彩色打印';
            }
        }
    }

    // 初始化图例模式描述
    updateLegendModeDescription();

    // 初始化门标记位置
    updateDoorPosition();

    // 初始化侧边栏tab系统
    initSidebarTabs();

    // 侧边栏tab系统
    function initSidebarTabs() {
        const tabItems = document.querySelectorAll('.tab-item');
        const tabContents = document.querySelectorAll('.tab-content');

        tabItems.forEach(function (tabItem) {
            tabItem.addEventListener('click', function () {
                const targetTab = this.dataset.tab;

                // 移除所有active类
                tabItems.forEach(item => item.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));

                // 添加active类到当前tab
                this.classList.add('active');
                const targetContent = document.getElementById('tab-' + targetTab);
                if (targetContent) {
                    targetContent.classList.add('active');
                }
            });
        });
    }

    // 门标记位置切换功能
    function updateDoorPosition() {
        const leftDoors = document.querySelectorAll('.left-door-abs');
        const rightDoors = document.querySelectorAll('.right-door-abs');

        // 隐藏所有门标记
        leftDoors.forEach(door => door.style.display = 'none');
        rightDoors.forEach(door => door.style.display = 'none');

        // 根据设置显示对应位置的门标记
        if (state.doorPosition === 'left') {
            leftDoors.forEach(door => door.style.display = 'block');
        } else if (state.doorPosition === 'right') {
            rightDoors.forEach(door => door.style.display = 'block');
        }
        // none情况下保持隐藏

        // 门标记现在使用绝对定位，不影响行号布局，无需调整margin
    }

    // 图片设置相关函数
    function initializeImageSettings() {
        if (state.headers.length < 3) return; // 至少需要学号、姓名和一个属性

        // 为每个属性初始化设置
        for (let i = 2; i < state.headers.length; i++) {
            const attributeName = state.headers[i];
            if (!attributeName || !attributeName.trim()) continue;

            if (!state.imageSettings.attributes[attributeName]) {
                state.imageSettings.attributes[attributeName] = {
                    enabled: true,
                    displayText: attributeName.charAt(0), // 默认显示第一个字符
                    treatSpecialAsYes: false
                };
            }
        }

        renderImageSettingsPanel();
    }

    function renderImageSettingsPanel() {
        const container = document.getElementById('attributeSettingsContainer');
        if (!container) return;

        container.innerHTML = '';

        for (let i = 2; i < state.headers.length; i++) {
            const attributeName = state.headers[i];
            if (!attributeName || !attributeName.trim()) continue;

            const setting = state.imageSettings.attributes[attributeName];
            if (!setting) continue;

            const attributeDiv = document.createElement('div');
            attributeDiv.className = 'attribute-setting';

            attributeDiv.innerHTML = `
                <h5>${attributeName}</h5>
                <div class="settings-row">
                    <label>
                        <input type="checkbox" ${setting.enabled ? 'checked' : ''}
                               onchange="updateAttributeSetting('${attributeName}', 'enabled', this.checked)">
                        启用标签
                    </label>
                </div>
                <div class="settings-row">
                    <label>显示文字：
                        <input type="text" value="${setting.displayText}"
                               onchange="updateAttributeSetting('${attributeName}', 'displayText', this.value)"
                               placeholder="标签文字">
                    </label>
                </div>
                <div class="special-status-setting">
                    <label>
                        <input type="checkbox" ${setting.treatSpecialAsYes ? 'checked' : ''}
                               onchange="updateAttributeSetting('${attributeName}', 'treatSpecialAsYes', this.checked)">
                        特殊状态当作"是"处理
                    </label>
                </div>
            `;

            container.appendChild(attributeDiv);
        }
    }

    // 全局函数，供HTML调用
    window.updateAttributeSetting = function (attributeName, property, value) {
        if (state.imageSettings.attributes[attributeName]) {
            state.imageSettings.attributes[attributeName][property] = value;
        }
    };

    function resetImageSettings() {
        // 重置为默认设置
        for (const attributeName in state.imageSettings.attributes) {
            state.imageSettings.attributes[attributeName] = {
                enabled: true,
                displayText: attributeName.charAt(0),
                treatSpecialAsYes: false
            };
        }

        // 重置新功能设置
        state.imageSettings.customTitle.enabled = false;
        state.imageSettings.customTitle.text = '班座位表';
        state.imageSettings.legendDisplay.enabled = false;
        state.imageSettings.weekDisplay.enabled = false;
        state.imageSettings.weekDisplay.weekNumber = 1;

        // 更新UI
        renderImageSettingsPanel();

        // 更新控件状态
        const enableCustomTitleCheckbox = document.getElementById('enableCustomTitle');
        const customTitleTextInput = document.getElementById('customTitleText');
        const enableLegendDisplayCheckbox = document.getElementById('enableLegendDisplay');
        const enableWeekDisplayCheckbox = document.getElementById('enableWeekDisplay');
        const weekNumberInput = document.getElementById('weekNumber');

        if (enableCustomTitleCheckbox) enableCustomTitleCheckbox.checked = false;
        if (customTitleTextInput) customTitleTextInput.value = '班座位表';
        if (enableLegendDisplayCheckbox) enableLegendDisplayCheckbox.checked = false;
        if (enableWeekDisplayCheckbox) enableWeekDisplayCheckbox.checked = false;
        if (weekNumberInput) weekNumberInput.value = 1;
    }

    // 功能区单选框事件监听
    const functionRadios = document.querySelectorAll('input[name="person-select"]');
    functionRadios.forEach(function (radio) {
        radio.addEventListener('change', function () {
            if (this.checked) {
                state.selectedId = this.value;
                // 切换功能时重置交换状态
                if (this.value !== 'swap-seat') {
                    resetSwapState();
                }
                // 显示或隐藏自动调位设置
                toggleAutoAdjustSettings(this.value === 'auto-adjust');
            }
        });
    });

    // 执行调位按钮事件监听
    const executeAdjustBtn = document.getElementById('executeAdjust');
    if (executeAdjustBtn) {
        executeAdjustBtn.addEventListener('click', function () {
            executeAutoAdjust();
        });
    }

    // 重置交换状态
    function resetSwapState() {
        if (state.swapFirstSeat) {
            // 移除第一个座位的高亮
            const firstSeat = document.querySelector(
                `.seat[data-group="${state.swapFirstSeat.g}"][data-line="${state.swapFirstSeat.l}"][data-index="${state.swapFirstSeat.s}"]`
            );
            if (firstSeat) {
                firstSeat.classList.remove('swap-selected');
            }
        }
        state.swapFirstSeat = null;
    }

    // 切换自动调位设置显示
    function toggleAutoAdjustSettings(show) {
        const settingsPanel = document.getElementById('autoAdjustSettings');
        if (settingsPanel) {
            settingsPanel.style.display = show ? 'block' : 'none';
        }
    }

    // 自动调位功能
    function executeAutoAdjust() {
        if (state.order.length === 0) {
            notify.warning('请先导入名单数据', { title: '自动调位', duration: 3000 });
            return;
        }

        const shiftSteps = parseInt(document.getElementById('shiftSteps').value) || 1;
        const shiftDirection = document.getElementById('shiftDirection').value;
        const columnDirection = document.getElementById('columnDirection').value;

        if (shiftSteps <= 0) {
            notify.error('移动步数必须大于0', { title: '参数错误', duration: 3000 });
            return;
        }

        // 收集所有非空座位的人员信息
        const seatPositions = [];
        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                for (let s = 0; s < seat_list[g][l].length; s++) {
                    const seatId = seat_list[g][l][s];
                    if (seatId && seatId !== 'EMPTY' && state.peopleById[seatId]) {
                        seatPositions.push({
                            g, l, s,
                            id: seatId,
                            person: state.peopleById[seatId]
                        });
                    }
                }
            }
        }

        if (seatPositions.length === 0) {
            notify.warning('没有找到已分配的座位', { title: '自动调位', duration: 3000 });
            return;
        }

        // 计算新位置
        const newAssignments = [];
        seatPositions.forEach(seat => {
            const newPos = calculateNewPosition(seat.g, seat.l, seat.s, shiftSteps, shiftDirection, columnDirection);
            newAssignments.push({
                oldPos: { g: seat.g, l: seat.l, s: seat.s },
                newPos: newPos,
                id: seat.id
            });
        });

        // 先清空所有原位置
        seatPositions.forEach(seat => {
            seat_list[seat.g][seat.l][seat.s] = 0;
        });

        // 分配到新位置
        newAssignments.forEach(assignment => {
            const { newPos, id } = assignment;
            seat_list[newPos.g][newPos.l][newPos.s] = id;
        });

        // 刷新显示
        refreshAllSeats();
        refreshAllSeatHighlights();
        refreshAllCorrectPositions();
        refreshNameListHighlights();

        const directionText = shiftDirection === 'backward' ? '后移' : '前移';
        const columnText = columnDirection === 'right' ? '向右换列' : '向左换列';
        notify.success(`成功调位 ${seatPositions.length} 个座位，每人${directionText} ${shiftSteps} 位，${columnText}`, {
            title: '调位完成',
            duration: 4000
        });
    }

    // 计算新座位位置（支持向前/向后移动，跨组循环，支持列方向选择）
    function calculateNewPosition(g, l, s, shiftSteps, direction = 'backward', columnDirection = 'right') {
        let newG = g, newL = l, newS = s;

        for (let step = 0; step < shiftSteps; step++) {
            if (direction === 'backward') {
                // 向后移动（座位号减小）
                newS--;
                if (newS < 0) {
                    // 换到上一列
                    if (columnDirection === 'right') {
                        // 向右换列：移动到右边一列的最后一个座位
                        newL++;
                        if (newL >= seat_list[newG].length) {
                            // 换到下一组的第一列
                            newG++;
                            if (newG >= seat_list.length) {
                                newG = 0; // 回到第一组
                            }
                            newL = 0;
                        }
                    } else {
                        // 向左换列：移动到左边一列的最后一个座位
                        newL--;
                        if (newL < 0) {
                            // 换到上一组的最后一列
                            newG--;
                            if (newG < 0) {
                                newG = seat_list.length - 1; // 回到最后一组
                            }
                            newL = seat_list[newG].length - 1;
                        }
                    }
                    newS = seat_list[newG][newL].length - 1; // 移动到该列的最后一个座位
                }
            } else {
                // 向前移动（座位号增大）
                newS++;
                if (newS >= seat_list[newG][newL].length) {
                    // 换到下一列
                    if (columnDirection === 'right') {
                        // 向右换列：移动到右边一列的第一个座位
                        newL++;
                        if (newL >= seat_list[newG].length) {
                            // 换到下一组的第一列
                            newG++;
                            if (newG >= seat_list.length) {
                                newG = 0; // 回到第一组
                            }
                            newL = 0;
                        }
                    } else {
                        // 向左换列：移动到左边一列的第一个座位
                        newL--;
                        if (newL < 0) {
                            // 换到上一组的最后一列
                            newG--;
                            if (newG < 0) {
                                newG = seat_list.length - 1; // 回到最后一组
                            }
                            newL = seat_list[newG].length - 1;
                        }
                    }
                    newS = 0; // 移动到该列的第一个座位
                }
            }
        }

        return { g: newG, l: newL, s: newS };
    }

    // 获取座位的一维索引
    function getSeatIndex(g, l, s) {
        let index = 0;

        // 前面完整大组的座位数
        for (let i = 0; i < g; i++) {
            for (let j = 0; j < seat_list[i].length; j++) {
                index += seat_list[i][j].length;
            }
        }

        // 当前大组前面小组的座位数
        for (let j = 0; j < l; j++) {
            index += seat_list[g][j].length;
        }

        // 当前小组内的位置
        index += s;

        return index;
    }

    // 获取总座位数
    function getTotalSeats() {
        let total = 0;
        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                total += seat_list[g][l].length;
            }
        }
        return total;
    }

    // 从一维索引获取三维坐标
    function getPositionFromIndex(index) {
        let currentIndex = 0;

        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                const seatCount = seat_list[g][l].length;
                if (currentIndex + seatCount > index) {
                    // 找到了目标位置
                    const s = index - currentIndex;
                    return { g, l, s };
                }
                currentIndex += seatCount;
            }
        }

        // 如果没找到，返回第一个位置（防错）
        return { g: 0, l: 0, s: 0 };
    }

    // 检查并更新正确位置状态（正确分配且无重复）
    function checkAndUpdateCorrectPosition(g, l, s, personId) {
        if (!personId || personId === 'EMPTY' || !state.peopleById[personId]) {
            return;
        }

        // 检查该学生是否有重复分配
        if (isPersonDuplicated(personId)) {
            // 有重复分配，不是正确位置
            state.correctPositions.delete(personId);
        } else {
            // 无重复分配，是正确位置
            state.correctPositions.add(personId);
        }
    }

    // 检查学生是否有重复分配
    function isPersonDuplicated(personId) {
        let count = 0;
        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                for (let s = 0; s < seat_list[g][l].length; s++) {
                    if (seat_list[g][l][s] === personId) {
                        count++;
                        if (count > 1) {
                            return true; // 找到重复，立即返回
                        }
                    }
                }
            }
        }
        return false; // 无重复
    }

    // 检查学生是否已被分配座位
    function isPersonAssigned(personId) {
        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                for (let s = 0; s < seat_list[g][l].length; s++) {
                    if (seat_list[g][l][s] === personId) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    // 刷新所有正确位置状态
    function refreshAllCorrectPositions() {
        state.correctPositions.clear();

        // 遍历所有已分配的学生
        state.order.forEach(personId => {
            if (isPersonAssigned(personId) && !isPersonDuplicated(personId)) {
                state.correctPositions.add(personId);
            }
        });
    }

    // 名单导入与渲染
    const excelInput = document.getElementById('excelInput')
    if (excelInput) {
        excelInput.addEventListener('change', function (e) {
            const target = e.target
            const file = target && target.files && target.files[0]
            if (!file) return
            handleFile(file)
            // 重置文件选择，便于连续导入同名文件
            target.value = ''
        })
    }

    function handleFile(file) {
        const ext = (file.name.split('.').pop() || '').toLowerCase()
        const reader = new FileReader()
        if (ext === 'csv') {
            reader.onload = function (evt) {
                const text = evt.target && evt.target.result ? evt.target.result : ''
                const wb = XLSX.read(text, { type: 'string' })
                processWorkbook(wb)
            }
            reader.readAsText(file, 'utf-8')
        } else {
            reader.onload = function (evt) {
                const data = evt.target && evt.target.result ? evt.target.result : null
                if (!data) return
                const wb = XLSX.read(new Uint8Array(data), { type: 'array' })
                processWorkbook(wb)
            }
            reader.readAsArrayBuffer(file)
        }
    }

    function processWorkbook(workbook) {
        if (!workbook || !workbook.SheetNames || workbook.SheetNames.length === 0) return
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' })
        if (!rows || rows.length === 0) return

        const headers = (rows[0] || []).map(function (h) { return String(h || '').trim() })
        const idHeader = headers[0] || '学号'
        const nameHeader = headers[1] || '姓名'

        const byId = {}
        const order = []

        for (let r = 1; r < rows.length; r++) {
            const row = rows[r] || []
            const id = String(row[0] != null ? row[0] : '').trim()
            const name = String(row[1] != null ? row[1] : '').trim()
            if (!id && !name) continue

            const person = { id: id, name: name }
            person[idHeader] = id
            person[nameHeader] = name

            for (let c = 2; c < headers.length; c++) {
                const key = headers[c] || ('字段' + (c + 1))
                const value = String(row[c] != null ? row[c] : '').trim()
                person[key] = value
            }

            if (id) {
                byId[id] = person
                order.push(id)
            }
        }

        state.headers = headers
        state.peopleById = byId
        state.order = order
        renderNameList(headers, byId, order)
        refreshAllSeatHighlights()
        refreshAllCorrectPositions()
        initializeImageSettings() // 初始化图片设置
    }

    function renderNameList(headers, byId, order) {
        const container = document.querySelector('.namelist')
        if (!container) return
        container.innerHTML = ''

        const displayHeaders = []
        displayHeaders.push(headers[0] || '学号')
        displayHeaders.push(headers[1] || '姓名')
        for (let c = 2; c < headers.length; c++) displayHeaders.push(headers[c])

        const table = document.createElement('table')
        const thead = document.createElement('thead')
        const headTr = document.createElement('tr')
        // 选择列
        const thSelect = document.createElement('th')
        thSelect.textContent = '选择'
        headTr.appendChild(thSelect)
        for (let i = 0; i < displayHeaders.length; i++) {
            const th = document.createElement('th')
            th.textContent = String(displayHeaders[i])
            headTr.appendChild(th)
        }
        thead.appendChild(headTr)
        table.appendChild(thead)

        const tbody = document.createElement('tbody')
        for (let i = 0; i < order.length; i++) {
            const id = order[i]
            const person = byId[id]
            const tr = document.createElement('tr')
            tr.dataset.id = id
            // 单选列
            const tdSelect = document.createElement('td')
            const radio = document.createElement('input')
            radio.type = 'radio'
            radio.name = 'person-select'
            radio.value = id
            radio.addEventListener('change', function () {
                state.selectedId = this.checked ? id : ''
            })
            tdSelect.appendChild(radio)
            tr.appendChild(tdSelect)
            for (let j = 0; j < displayHeaders.length; j++) {
                const key = displayHeaders[j]
                const td = document.createElement('td')
                td.textContent = person && person[key] != null ? String(person[key]) : ''
                if (j === 1) td.classList.add('person-name')
                tr.appendChild(td)
            }
            tbody.appendChild(tr)
        }

        table.appendChild(tbody)
        container.appendChild(table)
        refreshNameListHighlights()
    }

    function assignSelectedToSeat(g, l, s) {
        if (!state.selectedId) return

        const selector = '.seat[data-group="' + g + '"][data-line="' + l + '"][data-index="' + s + '"]'
        const seatDiv = document.querySelector(selector)

        if (state.selectedId === 'empty-seat') {
            // 标记为空置座位
            seat_list[g][l][s] = 'EMPTY'
            if (seatDiv) {
                const infoDiv = seatDiv.querySelector('.seat-info')
                infoDiv.innerHTML = ''
                seatDiv.className = 'seat empty-seat-marked'
            }
        } else if (state.selectedId === 'delete-seat') {
            // 清空座位
            seat_list[g][l][s] = 0
            if (seatDiv) {
                const infoDiv = seatDiv.querySelector('.seat-info')
                renderSeatInfo(infoDiv, null, [])
                seatDiv.className = 'seat' // 重置为普通座位
                seatDiv.style.borderColor = '#ccc'
                seatDiv.style.backgroundColor = 'white'
            }
        } else if (state.selectedId === 'swap-seat') {
            // 交换座位功能
            if (!state.swapFirstSeat) {
                // 选择第一个座位
                state.swapFirstSeat = { g, l, s }
                if (seatDiv) {
                    seatDiv.classList.add('swap-selected')
                }
                notify.info('请点击要交换的第二个座位', { title: '交换座位', duration: 3000 })
                return // 不刷新高亮，等待第二个座位
            } else {
                // 执行交换
                const first = state.swapFirstSeat
                const secondSeatId = seat_list[g][l][s]
                const firstSeatId = seat_list[first.g][first.l][first.s]

                // 交换座位数据
                seat_list[first.g][first.l][first.s] = secondSeatId
                seat_list[g][l][s] = firstSeatId

                // 刷新两个座位的显示
                refreshSeat(first.g, first.l, first.s)
                refreshSeat(g, l, s)

                // 重置交换状态
                resetSwapState()

                notify.success('座位交换完成！', { title: '交换成功' })
            }
        } else if (state.selectedId === 'auto-adjust') {
            // 自动调位模式下不处理座位点击
            notify.info('请使用右侧的"执行调位"按钮进行自动调位', {
                title: '自动调位',
                duration: 3000
            });
            return;
        } else {
            // 分配人员到座位
            seat_list[g][l][s] = state.selectedId
            if (seatDiv) {
                const infoDiv = seatDiv.querySelector('.seat-info')
                const person = state.peopleById[state.selectedId] || null
                renderSeatInfo(infoDiv, person, state.headers)
                applySeatStyles(seatDiv, person)
                seatDiv.className = 'seat' // 移除空置标记
            }

            // 检查正确位置
            checkAndUpdateCorrectPosition(g, l, s, state.selectedId);
        }

        refreshAllSeatHighlights()
        refreshNameListHighlights()
    }

    // 刷新单个座位显示
    function refreshSeat(g, l, s) {
        const selector = '.seat[data-group="' + g + '"][data-line="' + l + '"][data-index="' + s + '"]'
        const seatDiv = document.querySelector(selector)
        if (!seatDiv) return

        const id = seat_list[g][l][s]
        const infoDiv = seatDiv.querySelector('.seat-info')

        if (id === 'EMPTY') {
            // 空置座位
            infoDiv.innerHTML = ''
            seatDiv.className = 'seat empty-seat-marked'
        } else if (id && state.peopleById[id]) {
            // 有人的座位
            renderSeatInfo(infoDiv, state.peopleById[id], state.headers)
            applySeatStyles(seatDiv, state.peopleById[id])
            seatDiv.className = 'seat'
            // 检查正确位置
            checkAndUpdateCorrectPosition(g, l, s, id);
        } else {
            // 空座位
            renderSeatInfo(infoDiv, null, state.headers)
            seatDiv.className = 'seat'
            seatDiv.style.borderColor = '#ccc'
            seatDiv.style.backgroundColor = 'white'
        }
    }

    function renderSeatInfo(container, person, headers) {
        if (!container) return
        container.innerHTML = ''
        if (!person) {
            const span = document.createElement('span')
            span.textContent = '空'
            span.className = 'empty-seat'
            container.appendChild(span)
            return
        }

        // 显示姓名
        const nameDiv = document.createElement('div')
        nameDiv.className = 'seat-name'
        nameDiv.textContent = person.name || person[headers[1]] || ''
        if (nameDiv.textContent) nameDiv.classList.add('person-name')
        container.appendChild(nameDiv)

        // 图例开启时根据模式显示不同样式
        if (state.legendEnabled) {
            if (state.legendMode === 'print') {
                // 打印模式：使用文字样式
                applyPrintModeStyles(nameDiv, person, headers)
            } else {
                // 彩色模式：使用色块条
                createStatusBlocks(container, person, headers)
            }
        } else {
            // 图例关闭时显示文字状态
            const statusDiv = document.createElement('div')
            statusDiv.className = 'seat-status'
            const statusTexts = []

            for (let i = 2; i < headers.length; i++) {
                const key = headers[i]
                const value = person[key] != null ? String(person[key]).trim() : ''

                if (value === '1') {
                    statusTexts.push('是')
                } else if (value === '' || value === '0') {
                    statusTexts.push('否')
                } else {
                    statusTexts.push(value) // 特殊状态
                }
            }

            statusDiv.textContent = statusTexts.join(' ')
            container.appendChild(statusDiv)
        }
    }

    // 创建状态色块条
    function createStatusBlocks(container, person, headers) {
        // 过滤有效属性（忽略空白表头）
        const validAttributes = []
        for (let i = 2; i < headers.length; i++) {
            const key = headers[i]
            if (key && key.trim()) {
                validAttributes.push({ index: i, key: key })
            }
        }

        if (validAttributes.length === 0) return

        const blocksContainer = document.createElement('div')
        blocksContainer.className = 'status-blocks'

        validAttributes.forEach(function (attr, blockIndex) {
            const value = person[attr.key] != null ? String(person[attr.key]).trim() : ''

            const block = document.createElement('div')
            block.className = 'status-block'

            // 设置色块颜色
            if (value === '1') {
                block.style.backgroundColor = '#28a745' // 绿色 - 是
            } else if (value === '' || value === '0') {
                block.style.backgroundColor = '#dc3545' // 红色 - 否
            } else {
                // 特殊状态使用其他颜色
                const colors = ['#007bff', '#ffc107', '#6f42c1', '#fd7e14', '#20c997', '#e83e8c']
                block.style.backgroundColor = colors[blockIndex % colors.length]
            }

            // 设置宽度（自适应）
            const blockWidth = Math.max(8, Math.floor(100 / validAttributes.length))
            block.style.width = blockWidth + '%'

            blocksContainer.appendChild(block)
        })

        container.appendChild(blocksContainer)
    }

    // 应用打印模式样式
    function applyPrintModeStyles(nameDiv, person, headers) {
        // 重置所有打印样式类
        nameDiv.classList.remove('print-mode-bold', 'print-mode-italic', 'print-mode-underline',
            'print-mode-line-through', 'print-mode-overline', 'print-mode-small-caps')

        // 定义样式类数组
        const printStyles = [
            'print-mode-bold',
            'print-mode-italic',
            'print-mode-underline',
            'print-mode-line-through',
            'print-mode-overline',
            'print-mode-small-caps'
        ]

        // 处理有效属性
        let styleIndex = 0
        for (let i = 2; i < headers.length; i++) {
            const key = headers[i]
            if (!key || !key.trim()) continue // 忽略空白表头

            const value = person[key] != null ? String(person[key]).trim() : ''

            // 有特殊状态的按照"是"来表示，不做区分
            if (value === '1' || (value !== '' && value !== '0')) {
                if (styleIndex < printStyles.length) {
                    nameDiv.classList.add(printStyles[styleIndex])
                }
                styleIndex++
            }
        }
    }

    function getDuplicateAssignedIds() {
        const count = {}
        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                for (let s = 0; s < seat_list[g][l].length; s++) {
                    const id = seat_list[g][l][s]
                    if (!id) continue
                    count[id] = (count[id] || 0) + 1
                }
            }
        }
        const dup = {}
        Object.keys(count).forEach(function (id) {
            if (count[id] > 1) dup[id] = true
        })
        return dup
    }

    function refreshAllSeatHighlights() {
        const dup = getDuplicateAssignedIds()
        const allSeats = document.querySelectorAll('.seat')
        allSeats.forEach(function (seatDiv) {
            seatDiv.classList.remove('highlight')
            const infoName = seatDiv.querySelector('.person-name')
            if (infoName) infoName.classList.remove('highlight')
            const g = Number(seatDiv.dataset.group)
            const l = Number(seatDiv.dataset.line)
            const s = Number(seatDiv.dataset.index)
            const id = seat_list[g][l][s]
            if (id && dup[id]) {
                seatDiv.classList.add('highlight')
                if (infoName) infoName.classList.add('highlight')
            }
        })
    }

    function refreshNameListHighlights() {
        const dup = getDuplicateAssignedIds()
        const rows = document.querySelectorAll('.namelist tbody tr')
        rows.forEach(function (tr) {
            tr.classList.remove('highlight', 'correct-position')
            const id = tr.dataset.id || ''

            if (id && dup[id]) {
                // 重复分配高亮（黄色）- 优先级最高
                tr.classList.add('highlight')
            } else if (id && isPersonAssigned(id)) {
                // 已分配且无重复高亮（绿色）
                tr.classList.add('correct-position')
            }
        })
    }

    // 清空所有座位
    function clearAllSeats() {
        initSeatList()
        renderSeatTable()
        refreshAllSeatHighlights()
        refreshAllCorrectPositions()
        refreshNameListHighlights()
    }

    // 随机排位
    function randomAssignSeats() {
        if (state.order.length === 0) {
            notify.warning('请先导入名单', { title: '随机排位', duration: 3000 })
            return
        }

        // 保存当前的空置座位
        const emptySeats = []
        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                for (let s = 0; s < seat_list[g][l].length; s++) {
                    if (seat_list[g][l][s] === 'EMPTY') {
                        emptySeats.push({ g, l, s })
                    }
                }
            }
        }

        // 清空现有分配
        initSeatList()

        // 恢复空置座位
        emptySeats.forEach(function (seat) {
            seat_list[seat.g][seat.l][seat.s] = 'EMPTY'
        })

        // 计算可用座位数（排除空置座位）
        let availableSeats = []
        for (let g = 0; g < seat_list.length; g++) {
            for (let l = 0; l < seat_list[g].length; l++) {
                for (let s = 0; s < seat_list[g][l].length; s++) {
                    if (seat_list[g][l][s] !== 'EMPTY') {
                        availableSeats.push({ g, l, s })
                    }
                }
            }
        }

        // 人数不足时预留座位（从可用座位中预留）
        const availableIds = [...state.order]
        const reservedSeats = []

        if (availableIds.length < availableSeats.length) {
            const shortage = availableSeats.length - availableIds.length
            // 从右上角开始预留座位
            for (let i = 0; i < shortage && i < availableSeats.length; i++) {
                // 按右上角优先顺序排序可用座位
                const sortedSeats = availableSeats.sort(function (a, b) {
                    if (a.g !== b.g) return b.g - a.g // 大组号大的优先
                    if (a.l !== b.l) return b.l - a.l // 小组号大的优先
                    return a.s - b.s // 座位号小的优先
                })
                reservedSeats.push(sortedSeats[i])
            }
        }

        // 随机分配到可用座位
        const shuffledIds = [...availableIds]
        for (let i = shuffledIds.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
                ;[shuffledIds[i], shuffledIds[j]] = [shuffledIds[j], shuffledIds[i]]
        }

        let idIndex = 0
        for (const seat of availableSeats) {
            // 检查是否为预留座位
            const isReserved = reservedSeats.some(function (reserved) {
                return reserved.g === seat.g && reserved.l === seat.l && reserved.s === seat.s
            })

            if (!isReserved && idIndex < shuffledIds.length) {
                seat_list[seat.g][seat.l][seat.s] = shuffledIds[idIndex]
                idIndex++
            }
        }

        refreshAllSeats()
        refreshAllSeatHighlights()
        refreshAllCorrectPositions()
        refreshNameListHighlights()
    }



    // 刷新所有座位显示
    function refreshAllSeats() {
        const allSeats = document.querySelectorAll('.seat')
        allSeats.forEach(function (seatDiv) {
            const g = Number(seatDiv.dataset.group)
            const l = Number(seatDiv.dataset.line)
            const s = Number(seatDiv.dataset.index)
            const id = seat_list[g][l][s]

            if (id === 'EMPTY') {
                // 空置座位
                const infoDiv = seatDiv.querySelector('.seat-info')
                infoDiv.innerHTML = ''
                seatDiv.className = 'seat empty-seat-marked'
            } else if (id && state.peopleById[id]) {
                // 有人的座位
                const infoDiv = seatDiv.querySelector('.seat-info')
                renderSeatInfo(infoDiv, state.peopleById[id], state.headers)
                applySeatStyles(seatDiv, state.peopleById[id])
                seatDiv.className = 'seat'
            } else {
                // 空座位
                const infoDiv = seatDiv.querySelector('.seat-info')
                renderSeatInfo(infoDiv, null, state.headers)
                seatDiv.className = 'seat'
                seatDiv.style.borderColor = '#ccc'
                seatDiv.style.backgroundColor = 'white'
            }
        })
    }

    // 应用座位样式（仅保留性别的边框样式）
    function applySeatStyles(seatDiv, person) {
        // 重置为默认样式
        seatDiv.style.borderColor = '#ccc'
        seatDiv.style.backgroundColor = 'white'

        if (!state.legendEnabled || !person || state.legendMode === 'print') return

        // 只在彩色模式下应用性别属性的边框样式
        for (let i = 2; i < state.headers.length; i++) {
            const key = state.headers[i]

            // 只处理性别相关属性
            if (key && (key.includes('性别') || key.includes('性'))) {
                const value = String(person[key] || '').trim()

                if (value === '男' || value === '1') {
                    seatDiv.style.borderColor = '#007bff' // 蓝色边框
                    return
                } else if (value === '女' || value === '0') {
                    seatDiv.style.borderColor = '#e91e63' // 粉色边框
                    return
                }
            }
        }
    }

    // 保存工作区功能
    function saveWorkspace() {
        const workspaceData = {
            version: '1.0',
            timestamp: new Date().toISOString(),
            seatConfig: seatConfig,
            seat_list: seat_list,
            state: {
                headers: state.headers,
                peopleById: state.peopleById,
                order: state.order,
                legendEnabled: state.legendEnabled,
                legendMode: state.legendMode,
                doorPosition: state.doorPosition,
                imageSettings: state.imageSettings
            }
        };

        const dataStr = JSON.stringify(workspaceData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });

        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = 'seat_workspace_' + new Date().toISOString().slice(0, 19).replace(/:/g, '-') + '.bysce';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

        notify.success('工作区已保存！', { title: '保存成功' });
    }

    // 加载工作区功能
    function loadWorkspace(file) {
        if (!file.name.endsWith('.bysce')) {
            notify.error('请选择有效的工作区文件（.bysce格式）', { title: '文件格式错误' });
            return;
        }

        const reader = new FileReader();
        reader.onload = function (e) {
            try {
                const workspaceData = JSON.parse(e.target.result);

                // 验证文件格式
                if (!workspaceData.version || !workspaceData.seatConfig || !workspaceData.seat_list) {
                    throw new Error('无效的工作区文件格式');
                }

                // 恢复座位配置
                seatConfig.groupCount = workspaceData.seatConfig.groupCount;
                seatConfig.lineCount = workspaceData.seatConfig.lineCount;
                seatConfig.seatCount = workspaceData.seatConfig.seatCount;

                // 更新设置界面的输入值
                document.getElementById('groupCount').value = seatConfig.groupCount;
                document.getElementById('lineCount').value = seatConfig.lineCount;
                document.getElementById('seatCount').value = seatConfig.seatCount;

                // 恢复座位数据
                seat_list = workspaceData.seat_list;

                // 恢复状态数据
                if (workspaceData.state) {
                    state.headers = workspaceData.state.headers || [];
                    state.peopleById = workspaceData.state.peopleById || {};
                    state.order = workspaceData.state.order || [];
                    state.legendEnabled = workspaceData.state.legendEnabled !== undefined ? workspaceData.state.legendEnabled : true;
                    state.legendMode = workspaceData.state.legendMode || 'print';
                    state.doorPosition = workspaceData.state.doorPosition || 'left';
                    state.imageSettings = workspaceData.state.imageSettings || {
                        enableLabels: true,
                        attributes: {},
                        customTitle: {
                            enabled: false,
                            text: '班座位表'
                        },
                        legendDisplay: {
                            enabled: false
                        },
                        weekDisplay: {
                            enabled: false,
                            weekNumber: 1
                        }
                    };

                    // 确保新功能设置存在（向后兼容）
                    if (!state.imageSettings.customTitle) {
                        state.imageSettings.customTitle = { enabled: false, text: '班座位表' };
                    }
                    if (!state.imageSettings.legendDisplay) {
                        state.imageSettings.legendDisplay = { enabled: false };
                    }
                    if (!state.imageSettings.weekDisplay) {
                        state.imageSettings.weekDisplay = { enabled: false, weekNumber: 1 };
                    }

                    // 更新图例复选框状态
                    const legendCheckbox = document.getElementById('enableGlobalLegend');
                    if (legendCheckbox) {
                        legendCheckbox.checked = state.legendEnabled;
                    }

                    // 更新图例模式选择框状态
                    const legendModeSelect = document.getElementById('legendMode');
                    if (legendModeSelect) {
                        legendModeSelect.value = state.legendMode;
                    }
                    updateLegendModeDescription();

                    // 更新门标记位置选择框状态
                    const doorPositionSelect = document.getElementById('doorPosition');
                    if (doorPositionSelect) {
                        doorPositionSelect.value = state.doorPosition;
                    }
                    updateDoorPosition();

                    // 更新图片设置状态
                    const enableImageLabelsCheckbox = document.getElementById('enableImageLabels');
                    if (enableImageLabelsCheckbox) {
                        enableImageLabelsCheckbox.checked = state.imageSettings.enableLabels;
                    }

                    // 更新新功能控件状态
                    const enableCustomTitleCheckbox = document.getElementById('enableCustomTitle');
                    const customTitleTextInput = document.getElementById('customTitleText');
                    const enableLegendDisplayCheckbox = document.getElementById('enableLegendDisplay');
                    const enableWeekDisplayCheckbox = document.getElementById('enableWeekDisplay');
                    const weekNumberInput = document.getElementById('weekNumber');

                    if (enableCustomTitleCheckbox) {
                        enableCustomTitleCheckbox.checked = state.imageSettings.customTitle.enabled;
                    }
                    if (customTitleTextInput) {
                        customTitleTextInput.value = state.imageSettings.customTitle.text;
                    }
                    if (enableLegendDisplayCheckbox) {
                        enableLegendDisplayCheckbox.checked = state.imageSettings.legendDisplay.enabled;
                    }
                    if (enableWeekDisplayCheckbox) {
                        enableWeekDisplayCheckbox.checked = state.imageSettings.weekDisplay.enabled;
                    }
                    if (weekNumberInput) {
                        weekNumberInput.value = state.imageSettings.weekDisplay.weekNumber;
                    }

                    initializeImageSettings();
                }

                // 重新渲染界面
                renderSeatTable();
                if (state.headers.length > 0) {
                    renderNameList(state.headers, state.peopleById, state.order);
                }
                refreshAllSeats();
                refreshAllSeatHighlights();
                refreshNameListHighlights();

                notify.success('工作区加载成功！', { title: '加载完成' });

            } catch (error) {
                notify.error('加载工作区失败：' + error.message, { title: '加载失败', duration: 6000 });
                console.error('Load workspace error:', error);
            }
        };

        reader.onerror = function () {
            notify.error('读取文件失败', { title: '文件读取错误' });
        };

        reader.readAsText(file, 'utf-8');
    }

    // 导出为Excel功能
    function exportToExcel() {
        if (state.order.length === 0) {
            notify.warning('请先导入名单数据', { title: '导出Excel', duration: 3000 });
            return;
        }

        // 创建工作簿
        const wb = XLSX.utils.book_new();

        // 创建座位表数据
        const seatData = [];

        // 添加标题行
        const maxCols = Math.max(...seat_list.map(group =>
            group.reduce((max, line) => Math.max(max, line.length), 0)
        )) * seatConfig.lineCount;

        const titleRow = ['座位表'];
        for (let i = 1; i < maxCols + 1; i++) {
            titleRow.push('');
        }
        seatData.push(titleRow);

        // 为每个大组创建行
        for (let g = 0; g < seat_list.length; g++) {
            const groupRows = [];
            const maxSeats = Math.max(...seat_list[g].map(line => line.length));

            // 为每个座位位置创建行
            for (let s = 0; s < maxSeats; s++) {
                const row = [`大组${g + 1}`];

                // 为每个小组添加列
                for (let l = 0; l < seat_list[g].length; l++) {
                    if (s < seat_list[g][l].length) {
                        const seatId = seat_list[g][l][s];
                        if (seatId === 'EMPTY') {
                            row.push('空置');
                        } else if (seatId && state.peopleById[seatId]) {
                            const person = state.peopleById[seatId];
                            row.push(person.name || person[state.headers[1]] || '');
                        } else {
                            row.push('');
                        }
                    } else {
                        row.push('');
                    }
                }

                groupRows.push(row);
            }

            seatData.push(...groupRows);
            seatData.push([]); // 空行分隔大组
        }

        // 创建工作表
        const ws = XLSX.utils.aoa_to_sheet(seatData);
        XLSX.utils.book_append_sheet(wb, ws, '座位表');

        // 添加名单工作表
        if (state.headers.length > 0) {
            const nameData = [state.headers];
            state.order.forEach(id => {
                const person = state.peopleById[id];
                const row = state.headers.map(header => person[header] || '');
                nameData.push(row);
            });

            const nameWs = XLSX.utils.aoa_to_sheet(nameData);
            XLSX.utils.book_append_sheet(wb, nameWs, '名单');
        }

        // 导出文件
        const filename = 'seat_chart_' + new Date().toISOString().slice(0, 19).replace(/:/g, '-') + '.xlsx';
        XLSX.writeFile(wb, filename);

        notify.success('Excel文件导出成功！', { title: '导出完成' });
    }

    // 导出为图片功能
    function exportToImage() {
        if (state.order.length === 0) {
            notify.warning('请先导入名单数据', { title: '导出图片', duration: 3000 });
            return;
        }

        // 创建canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // 计算画布尺寸
        const seatWidth = 80;
        const seatHeight = 50;
        const lineGap = 10; // 小组间距
        const groupGap = 40; // 大组间距
        const padding = 30;
        const titleHeight = 40;
        const podiumHeight = 50; // 讲台区域高度
        const bottomLabelsHeight = 40; // 下方标注区域高度
        const rowNumberWidth = 25; // 行号宽度

        // 计算每个大组的最大座位数
        const maxSeatsPerGroup = Math.max(...seat_list.map(group =>
            Math.max(...group.map(line => line.length))
        ));

        // 计算画布宽度：行号 + 所有大组的宽度 + 大组间距 + 行号
        const groupWidth = seatConfig.lineCount * seatWidth + (seatConfig.lineCount - 1) * lineGap;
        const canvasWidth = rowNumberWidth * 2 + seatConfig.groupCount * groupWidth + (seatConfig.groupCount - 1) * groupGap + 2 * padding;

        // 计算画布高度：标题 + 座位 + 下方标注 + 讲台
        const canvasHeight = titleHeight + maxSeatsPerGroup * seatHeight + (maxSeatsPerGroup - 1) * 5 + bottomLabelsHeight + podiumHeight + 2 * padding;

        // 设置高分辨率
        const scale = 2;
        canvas.width = canvasWidth * scale;
        canvas.height = canvasHeight * scale;
        ctx.scale(scale, scale);

        // 设置背景色
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // 绘制座位表
        drawSchoolStyleSeatTable(ctx, canvasWidth, canvasHeight, seatWidth, seatHeight, lineGap, groupGap, padding, titleHeight, podiumHeight, bottomLabelsHeight, rowNumberWidth, maxSeatsPerGroup);

        // 转换为图片并下载
        canvas.toBlob(function (blob) {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = 'seat_chart_' + new Date().toISOString().slice(0, 19).replace(/:/g, '-') + '.png';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);

            notify.success('图片导出成功！', { title: '导出完成' });
        }, 'image/png');
    }

    // 绘制中国学校风格的座位表
    function drawSchoolStyleSeatTable(ctx, canvasWidth, canvasHeight, seatWidth, seatHeight, lineGap, groupGap, padding, titleHeight, podiumHeight, bottomLabelsHeight, rowNumberWidth, maxSeatsPerGroup) {
        // 设置字体和颜色
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 绘制标题
        ctx.fillStyle = 'black';
        ctx.font = 'bold 18px Microsoft YaHei, Arial, sans-serif';
        const titleText = state.imageSettings.customTitle.enabled ?
            state.imageSettings.customTitle.text : '班座位表';
        ctx.fillText(titleText, canvasWidth / 2, padding + 15);

        // 座位表起始位置
        const seatStartY = padding + titleHeight;
        const seatStartX = padding + rowNumberWidth;

        // 绘制左侧行号
        ctx.fillStyle = 'black';
        ctx.font = '12px Microsoft YaHei, Arial, sans-serif';
        ctx.textAlign = 'center';
        for (let i = 0; i < maxSeatsPerGroup; i++) {
            const rowY = seatStartY + i * (seatHeight + 5) + seatHeight / 2;
            ctx.fillText((maxSeatsPerGroup - i).toString(), padding + rowNumberWidth / 2, rowY);
        }

        // 计算组宽度
        const groupWidth = seatConfig.lineCount * seatWidth + (seatConfig.lineCount - 1) * lineGap;

        let currentX = seatStartX;

        // 遍历每个大组
        for (let g = 0; g < seat_list.length; g++) {
            const group = seat_list[g];
            let lineX = currentX;

            // 遍历大组内的每个小组（横向排列）
            for (let l = 0; l < group.length; l++) {
                const line = group[l];
                let seatY = seatStartY;

                // 绘制小组内的每个座位（纵向排列）
                for (let s = 0; s < line.length; s++) {
                    const seatId = line[s];
                    const seatX = lineX;

                    // 绘制座位边框（黑色）
                    ctx.strokeStyle = 'black';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(seatX, seatY, seatWidth, seatHeight);

                    // 设置座位背景色
                    if (seatId === 'EMPTY') {
                        ctx.fillStyle = '#f0f0f0'; // 灰色背景表示空置
                    } else {
                        ctx.fillStyle = 'white'; // 白色背景
                    }
                    ctx.fillRect(seatX + 1, seatY + 1, seatWidth - 2, seatHeight - 2);

                    // 绘制座位信息
                    ctx.fillStyle = 'black';
                    ctx.font = '12px Microsoft YaHei, Arial, sans-serif';

                    if (seatId === 'EMPTY') {
                        ctx.fillText('空置', seatX + seatWidth / 2, seatY + seatHeight / 2);
                    } else if (seatId && state.peopleById[seatId]) {
                        const person = state.peopleById[seatId];
                        const name = person.name || person[state.headers[1]] || '';

                        // 绘制姓名
                        ctx.font = 'bold 12px Microsoft YaHei, Arial, sans-serif';
                        ctx.fillText(name, seatX + seatWidth / 2, seatY + seatHeight / 2 - 5);

                        // 绘制学号（如果有）
                        if (person.id || person[state.headers[0]]) {
                            ctx.font = '9px Microsoft YaHei, Arial, sans-serif';
                            ctx.fillStyle = '#666';
                            const studentId = person.id || person[state.headers[0]] || '';
                            ctx.fillText(studentId, seatX + seatWidth / 2, seatY + seatHeight / 2 + 8);
                        }

                        // 绘制新的状态标签（右上角）
                        if (state.imageSettings.enableLabels && state.headers.length > 2) {
                            drawImageStatusLabels(ctx, seatX, seatY, seatWidth, seatHeight, person);
                        }
                    } else {
                        // 空座位
                        ctx.fillStyle = '#ccc';
                        ctx.font = '10px Microsoft YaHei, Arial, sans-serif';
                        ctx.fillText('空', seatX + seatWidth / 2, seatY + seatHeight / 2);
                    }

                    seatY += seatHeight + 5; // 座位间距
                }

                lineX += seatWidth + lineGap; // 移动到下一个小组
            }

            currentX += groupWidth + groupGap; // 移动到下一个大组
        }

        // 绘制右侧行号
        const rightNumberX = canvasWidth - padding - rowNumberWidth / 2;
        for (let i = 0; i < maxSeatsPerGroup; i++) {
            const rowY = seatStartY + i * (seatHeight + 5) + seatHeight / 2;
            ctx.fillText((maxSeatsPerGroup - i).toString(), rightNumberX, rowY);
        }

        // 绘制门标注（根据设置决定位置）
        if (state.doorPosition !== 'none') {
            ctx.fillStyle = '#666';
            ctx.font = '11px Microsoft YaHei, Arial, sans-serif';
            ctx.textAlign = 'center';

            let doorX;
            if (state.doorPosition === 'left') {
                doorX = padding + rowNumberWidth / 2; // 左侧门标记位置
            } else {
                doorX = rightNumberX; // 右侧门标记位置
            }

            // 绘制后门标注（上方）
            const backDoorY = seatStartY - 20; // 增加距离，避免被座位边框遮挡
            ctx.fillText('后门', doorX, backDoorY);

            // 绘制前门标注（下方）
            const frontDoorY = seatStartY + maxSeatsPerGroup * seatHeight + (maxSeatsPerGroup - 1) * 5 + 10;
            ctx.fillText('前门', doorX, frontDoorY);
        }

        // 绘制下方组别标注区域
        const bottomY = seatStartY + maxSeatsPerGroup * seatHeight + (maxSeatsPerGroup - 1) * 5 + 20;

        // 绘制组别标注
        ctx.fillStyle = '#002896';
        ctx.font = 'bold 12px Microsoft YaHei, Arial, sans-serif';
        ctx.textAlign = 'center';
        let groupLabelX = seatStartX;

        for (let g = 0; g < seatConfig.groupCount; g++) {
            ctx.fillText(`第${g + 1}组`, groupLabelX + groupWidth / 2, bottomY);
            groupLabelX += groupWidth + groupGap;
        }

        // 绘制讲台
        const podiumY = bottomY + 30;
        const podiumWidth = 120;
        const podiumX = (canvasWidth - podiumWidth) / 2;

        // 绘制讲台边框（无填充背景）
        ctx.strokeStyle = '#002896';
        ctx.lineWidth = 2;
        ctx.strokeRect(podiumX, podiumY, podiumWidth, 30);

        // 绘制讲台文字
        ctx.fillStyle = '#002896';
        ctx.font = 'bold 14px Microsoft YaHei, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('讲台', podiumX + podiumWidth / 2, podiumY + 15);

        // 绘制启用周（右上角）
        if (state.imageSettings.weekDisplay.enabled) {
            ctx.fillStyle = '#666';
            ctx.font = '12px Microsoft YaHei, Arial, sans-serif';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'top';
            const weekText = `第${state.imageSettings.weekDisplay.weekNumber}周启用`;
            ctx.fillText(weekText, canvasWidth - padding, padding);
        }

        // 绘制标签图例（右下角）
        if (state.imageSettings.legendDisplay.enabled && state.imageSettings.enableLabels) {
            drawLegendInImage(ctx, canvasWidth, canvasHeight, padding);
        }
    }

    // 绘制标签图例（右下角）
    function drawLegendInImage(ctx, canvasWidth, canvasHeight, padding) {
        // 收集所有启用的标签
        const legends = [];
        for (let i = 2; i < state.headers.length; i++) {
            const attributeName = state.headers[i];
            if (!attributeName || !attributeName.trim()) continue;

            const setting = state.imageSettings.attributes[attributeName];
            if (!setting || !setting.enabled || !setting.displayText) continue;

            legends.push({
                text: setting.displayText,
                description: attributeName
            });
        }

        if (legends.length === 0) return;

        // 设置图例样式
        ctx.save();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        // 计算图例区域
        const legendItemHeight = 16;
        const legendWidth = 120;
        const legendHeight = legends.length * legendItemHeight + 10;
        const legendX = canvasWidth - legendWidth - padding;
        const legendY = canvasHeight - legendHeight - padding;

        // 绘制图例背景
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(legendX - 5, legendY - 5, legendWidth + 10, legendHeight + 10);
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.strokeRect(legendX - 5, legendY - 5, legendWidth + 10, legendHeight + 10);

        // 绘制图例标题
        ctx.fillStyle = '#333';
        ctx.font = 'bold 10px Microsoft YaHei, Arial, sans-serif';
        ctx.fillText('标签说明', legendX, legendY);

        // 绘制每个图例项
        ctx.font = '9px Microsoft YaHei, Arial, sans-serif';
        for (let i = 0; i < legends.length; i++) {
            const legend = legends[i];
            const itemY = legendY + 12 + i * legendItemHeight;

            // 绘制标签样本
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.fillRect(legendX, itemY, 12, 10);
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 0.5;
            ctx.strokeRect(legendX, itemY, 12, 10);

            // 绘制标签文字
            ctx.fillStyle = '#333';
            ctx.textAlign = 'center';
            ctx.fillText(legend.text, legendX + 6, itemY + 1);

            // 绘制描述
            ctx.textAlign = 'left';
            ctx.fillText(` - ${legend.description}`, legendX + 15, itemY + 1);
        }

        ctx.restore();
    }

    // 绘制新的状态标签（优化布局）
    function drawImageStatusLabels(ctx, seatX, seatY, seatWidth, seatHeight, person) {
        const labels = [];

        // 收集需要显示的标签
        for (let i = 2; i < state.headers.length; i++) {
            const attributeName = state.headers[i];
            if (!attributeName || !attributeName.trim()) continue;

            const setting = state.imageSettings.attributes[attributeName];
            if (!setting || !setting.enabled) continue;

            const value = person[attributeName] != null ? String(person[attributeName]).trim() : '';

            // 判断是否为"是"状态
            let shouldShow = false;
            if (value === '1') {
                shouldShow = true;
            } else if (value !== '' && value !== '0') {
                // 特殊状态
                shouldShow = setting.treatSpecialAsYes;
            }

            if (shouldShow && setting.displayText) {
                labels.push(setting.displayText);
            }
        }

        if (labels.length > 0) {
            ctx.save();

            // 根据标签数量调整布局
            if (labels.length === 1) {
                // 单个标签：右上角
                drawSingleLabel(ctx, seatX, seatY, seatWidth, seatHeight, labels[0]);
            } else {
                // 多个标签：都在右上角，水平排列
                drawMultipleLabelsHorizontal(ctx, seatX, seatY, seatWidth, seatHeight, labels);
            }

            ctx.restore();
        }
    }

    function drawSingleLabel(ctx, seatX, seatY, seatWidth, seatHeight, text, position = 'top') {
        // 设置字体
        ctx.font = 'bold 9px Microsoft YaHei, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 计算文字尺寸
        const textMetrics = ctx.measureText(text);
        const textWidth = textMetrics.width;
        const labelWidth = Math.max(textWidth + 6, 16); // 最小宽度16px
        const labelHeight = 12;

        // 计算标签位置（向右上方移动，遮住边框）
        const labelX = seatX + seatWidth - labelWidth + 2; // 向右移动，遮住右边框
        const labelY = seatY - 2; // 向上移动，遮住上边框

        // 绘制圆角背景
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.roundRect(labelX, labelY, labelWidth, labelHeight, 2);
        ctx.fill();

        // 绘制边框
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(labelX, labelY, labelWidth, labelHeight, 2);
        ctx.stroke();

        // 绘制文字
        ctx.fillStyle = '#333';
        ctx.fillText(text, labelX + labelWidth / 2, labelY + labelHeight / 2);
    }

    function drawMultipleLabelsHorizontal(ctx, seatX, seatY, seatWidth, seatHeight, labels) {
        // 设置字体
        ctx.font = 'bold 9px Microsoft YaHei, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const labelHeight = 12;
        const gap = 2; // 标签间距

        // 计算每个标签的宽度
        const labelWidths = labels.map(text => {
            const textMetrics = ctx.measureText(text);
            return Math.max(textMetrics.width + 6, 16);
        });

        // 计算总宽度
        const totalWidth = labelWidths.reduce((sum, width) => sum + width, 0) + gap * (labels.length - 1);

        // 计算起始位置
        const startX = seatX + seatWidth - totalWidth + 2; // 向右移动，遮住边框
        const labelY = seatY - 2; // 向上移动，遮住上边框

        // 绘制所有标签
        let currentX = startX;

        for (let i = 0; i < labels.length; i++) {
            const text = labels[i];
            const labelWidth = labelWidths[i];

            // 绘制背景
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.beginPath();
            ctx.roundRect(currentX, labelY, labelWidth, labelHeight, 2);
            ctx.fill();

            // 绘制边框
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.roundRect(currentX, labelY, labelWidth, labelHeight, 2);
            ctx.stroke();

            // 绘制文字
            ctx.fillStyle = '#333';
            ctx.fillText(text, currentX + labelWidth / 2, labelY + labelHeight / 2);

            // 移动到下一个标签位置
            currentX += labelWidth + gap;
        }
    }
});
