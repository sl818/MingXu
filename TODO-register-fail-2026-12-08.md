# 已修复 · 注册成功却提示「注册失败」（v317，2026-12-08）

> 记录时间：2026-12-07 22:28；修复时间：2026-12-08 13:20。
>
> **真正根因（v317 已修复）**：`cloudDoRegister()` 里
> `const mode = form.getAttribute('data-mode') || 'invite';`（局部 const）与函数后面的
> `mode = 'app';`（全局模式变量）**撞名**。赋值时抛
> `TypeError: Assignment to constant variable.`，被 `catch` 捕获后写进表单错误位 ——
> 此时 **register 接口已成功、账号已创建、后端已登录**，所以「提示失败、实际成功、
> 重新登录能进」三个现象完全吻合。
> 修复：局部变量改名 `regMode`（声明 1 处 + 使用 2 处）。浏览器实测 7/7 通过。
>
> 下面第一节「根因」是当时的**方向推断**（同步失败误报），**不是本 bug 的根因**；
> 但那一节指出的结构缺陷真实存在，v317 一并修好了（同步移出主 try + 4 处 `mode='landing'` 改造）。

## 一、现象（用户朋友实测反馈）

- 注册时输入邮箱验证码，点「注册」，界面提示 **「注册失败」**
- 但后台看**账号是创建成功的**
- 用同一组邮箱密码**重新登录能登录上**

## 二、根因（已定位到结构，可直接动手）

`index.html` 的 `cloudDoRegister()` 把「注册成功」和「之后的所有步骤」放在**同一个 try** 里：

```js
try {
  await cloudFetchMe();
  const res = await cloudApi('register', { display_name, email, password, invite, code });
  // ↑ 到这里账号已创建 + 后端已 lb_session_login()，会话已建立
  ...
  closeModal();
  notify('ok', '注册成功，正在同步…');
  render();                       // ← 从这里开始，任何异常
  await cloudSyncFromServer({ manual: true });   // ← 都会被下面的 catch 捕获
  if (view === 'settings') render();
} catch (e) {
  if (errEl) errEl.textContent = e.message || '注册失败';   // ← 误报：账号其实是成功的
  else notify('err', e.message || '注册失败');
} finally {
  if (btn) btn.disabled = false;
}
```

**结论**：注册成功之后的任一步骤（`render()` / 状态初始化 / 同步）出任何问题，用户就会看到「注册失败」，而账号已经建好且已登录。文案与事实不符。

### 已排除的可能

| 排除项 | 依据 |
|---|---|
| 后端返回「注册失败」 | `api.php` 的 `register` 在账号已落库但读不回时，返回的是 `lb_fail('账号已创建，但初始化没完成。请直接用刚才的邮箱和密码登录', 500, 'registered_but_uninitialized')`，**文案不是「注册失败」** |
| `lastInsertId` 返回 0 | v126 已修：紧跟 INSERT 取，且 `$newUid <= 0` 时按邮箱回查（`api.php` 约 310-330 行，代码里有注释说明这个历史坑） |
| 同步异常外抛 | `cloudSyncFromServer()` 内部自带 try/catch（catch 里 `handleCloudError(e)` + `mode = 'landing'`），**不会向外抛** |
| 官网侧的文案 | 官网 `home.html` 写的是 `(err && err.message) || '注册失败'`，`api()` 抛错时 message 总有值（后端 error 或 `请求失败（HTTP xxx）`），线上实测官网登录链路 14 项全通 |

**「注册失败」这四个字只可能来自前端兜底 `e.message || '注册失败'`**，即异常对象没有 message（`throw ''` / `throw {}` / 非 Error 的 rejection），或 `errEl` 为 null 走了 `notify('err', ...)` toast 分支。

### 还需要确认的一步（定位到具体哪一步）

需要那次注册的**后端响应**。让用户提供注册时间点后查：

1. `/www/wwwlogs/todo.csl88.top.log` 里那次 `action=register` 的**状态码 + 响应字节数**
2. PHP 错误日志（宝塔 → 日志）

判读：
- 状态码 **200** 但前端仍报错 → 是 `render()` 或状态初始化抛异常（JS 侧）
- 状态码 **500** → 后端在写入之后出错（但账号已落库）

## 三、顺带发现：本次 v316 落地的遗漏（同一批修）

`cloudSyncFromServer()` 里有 **4 处 `mode = 'landing'`**，这些是「已登录但同步失败」的分支，v316 之后它们会**渲染主站的旧首页**（`landingHtml()`）——与「旧首页不要了」矛盾：

1. `cloudApplyRemote()` 返回 false → `cloud.ready = false; mode = 'landing'; render(); return;`
2. 旧本地数据迁移 `cloudPush` 失败 → `cloud.error = '旧本地数据还没上传成功…'; mode = 'landing'; render();`
3. 新账号首次 `cloudPush` 失败 → `cloud.ready = false; mode = 'landing'; render(); return;`
4. catch 兜底 → `cloud.ready = false; handleCloudError(e, manual); mode = 'landing'; render();`

**这里不能简单改成跳官网 `goHome()`**：官网检测到已登录会跳回工作台，形成循环。
正确做法：**已登录时同步失败就停在 `app` 模式**，显示错误与重试入口（主站已有 `data-act="cloud-retry"` → `cloudInit(true)`），不切 mode。

## 四、修复建议（只改主站 `index.html`，不动后端）

### 1. 注册：把渲染与同步移出注册 try

```js
      closeModal();
      notify('ok', '注册成功，正在同步…');
      render();
      try {
        await cloudSyncFromServer({ manual: true });
      } catch (syncErr) {
        notify('warn', '账号已开通，数据同步稍后自动重试');
      }
      if (view === 'settings') render();
    } catch (e) {
      // 这里只剩 register 接口本身失败，账号还没创建，文案才成立
      if (errEl) errEl.textContent = e.message || '注册失败';
      else notify('err', e.message || '注册失败');
    }
```

`cloudDoLogin()` 是**同构问题**（登录成功后 sync 失败会显示「登录失败」），一并处理。

### 2. 同步失败不再切 landing

把上面 4 处 `mode = 'landing'` 改为停在 app 模式（例如 `cloud.ready = false; cloudRefreshUI(); render();`），保留错误提示与重试入口。

### 3. 建议顺带加固（可选）

`cloudDoRegister` / `cloudDoLogin` 的 catch 里，若 `res` 已经拿到（账号已创建），不要用「注册失败 / 登录失败」文案，改为「账号已开通，但初始化没完成，请直接登录」。

## 五、改完怎么验证

1. `python tools/run_e2e.py --quick`（约 50s）
2. `e2e/verify-v15.py`、`e2e/regression-v3.py`、`e2e/verify-mobile-nav.py`、`e2e/verify-batch2/3/4.py`（**分开跑**，串一条会 SIGTERM）
3. 浏览器实测：注册 → 看到「注册成功」而非「注册失败」；人为断网触发同步失败 → 停在工作台显示错误，不跳旧首页
4. **不要动** `data-act="cloud-login"` 旧登录弹窗——174 个 e2e 脚本靠它登录

## 六、相关上下文（明天可能需要）

- 官网 = `home.html`（独立文件），工作台 = `index.html` **不改名**，根路径靠 nginx `index home.html index.html;` 指向官网
- 跳转入口只有 `goHome()`（`IS_LOCAL_HOST` / `HAS_RESET_TOKEN` 两处豁免）
- 登录态是同域 session cookie（`path=/`、SameSite=Lax），官网与工作台天然共享，后端零改动
- SW navigate 缓存键已改为 `origin + pathname`（v316），官网与工作台离线缓存互不覆盖
- 线上注册模式是 **`email`**（`me.registration_mode`），站点已配发信服务
- 线上实测（2026-12-07）：未登录停留官网 ✓ / email 模式渲染 ✓ / 登录跳工作台 ✓ / 已登录访问根路径跳工作台 ✓ / 退出跳官网 ✓ / 会话已清 ✓
- 测试账号唯一：`test@sl00.top`（id=4）；**口令见本机 `.env.local` 或环境变量 `LB_PWD`，不写入本文档**。**单设备登录**：登录会推 `session_epoch` 踢掉其他设备，用完 `logout`
- 落地包在 `产品页/` 目录（home.html / index.html / service-worker.js / assets/og-cover.png / icons/apple-touch-icon-180.png / nginx 配置）
- v316 **未 commit、未打包**（按用户纪律）；工作区 `git status` 有 `M index.html`、`M service-worker.js` 与若干未跟踪文件
