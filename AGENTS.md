# AGENTS.md

My Todo —— 个人任务管理 Web App。Linear 风格，简洁、现代、专业。

## 技术栈

| 技术 | 用途 |
|---|---|
| Vue 3 | 前端框架 |
| Vite | 项目构建工具 |
| Vue Router | 页面路由（Hash 模式，适配 GitHub Pages） |
| Pinia | 状态管理 |
| Tailwind CSS | 页面样式和布局 |
| shadcn-vue | 可定制 UI 组件 |
| @lucide/vue | 统一风格的图标（原 lucide-vue-next 已废弃） |
| Dexie.js | IndexedDB 操作 |
| Day.js | 日期处理 |

第一版不引入后端、云数据库和账号系统。

## 项目规则

1. 使用 Vue 3 Composition API。
2. 第一版使用 JavaScript，不使用 TypeScript。
3. 组件必须合理拆分，禁止把整个项目写在一个文件中。
4. 页面、业务逻辑和数据访问层分离。
5. 遵循统一的颜色、字体、间距和组件设计规范。
6. 优先复用已有组件，避免重复造轮子。
7. 未经允许不得随意更换技术栈。
8. 未经允许不得引入不必要的依赖。
9. 修改完成后运行必要的检查和构建。
10. 第一版不引入后端、云数据库和账号系统。
11. 每个阶段完成后向用户汇报变更内容和验收结果。

## 分层架构

用户操作 → Vue 组件 → Pinia Action / 业务逻辑 → Repository → Dexie → IndexedDB

| 层 | 目录 | 职责 |
|---|---|---|
| 用户界面层 | `src/views/`、`src/components/` | 页面和可复用组件 |
| 业务逻辑层 | `src/services/` | 任务新增、修改、删除、筛选等规则 |
| 状态管理层 | `src/stores/` | 应用运行时状态 |
| 数据访问层 | `src/repositories/` | 对数据库的读写封装 |
| 本地数据层 | `src/db/` | Dexie + IndexedDB |

页面组件不要直接散落数据库操作。Pinia 负责运行时状态，IndexedDB 负责数据持久化。

## 目录结构

```text
my-todo/
├── public/
│   └── icons/
├── src/
│   ├── assets/
│   │   └── styles/main.css
│   ├── components/
│   │   ├── ui/          # shadcn-vue 生成的组件（nova 样式）
│   │   ├── layout/
│   │   ├── todo/
│   │   └── common/
│   ├── composables/      # useTheme 等
│   ├── lib/             # 日期格式化、任务元信息、快捷输入解析
│   ├── views/
│   ├── stores/          # Pinia 运行时状态
│   ├── db/              # Dexie 实例与版本管理
│   ├── repositories/    # 数据访问层，唯一允许直接操作 Dexie 的地方
│   ├── services/        # 业务规则：筛选、排序、分组、统计、导入校验
│   ├── router/
│   ├── App.vue
│   └── main.js
├── AGENTS.md
├── components.json
├── index.html
├── jsconfig.json
├── package.json
└── vite.config.js
```

路径别名 `@/*` 指向 `src/*`，同时声明在 `vite.config.js` 和 `jsconfig.json` 中。

## UI 组件

- 基础组件来自 shadcn-vue（`components.json` 中 `style: reka-nova`、`typescript: false`）。
- 图标统一使用 `@lucide/vue`。
- 颜色、圆角、动效统一在 `src/assets/styles/main.css` 的 token 中定义，组件内不要写死色值。

## UI 设计规范

参考 Linear：简洁、现代、专业。

- 使用中性色作为主要色彩，强调色适度使用。
- 充足的留白，清晰的信息层级。
- 避免过多卡片和边框。
- 避免大面积渐变和夸张阴影。
- 动画自然、克制，普通微交互控制在 120–220ms。
- 图标风格统一。
- 尊重用户的减少动态效果设置（`prefers-reduced-motion`）。

桌面端：左侧导航栏 + 顶部工具栏 + 中央内容区，合理控制最大宽度。
移动端：适配窄屏，侧边栏转抽屉或底部导航，无横向溢出，表单和弹窗适配手机。

## 数据模型

### tasks

| 字段 | 类型 | 说明 |
|---|---|---|
| id | String | 唯一标识 |
| title | String | 任务标题，必填 |
| description | String | 任务描述 |
| status | String | `todo` / `done` |
| priority | String | `low` / `medium` / `high` |
| categoryId | String / null | 所属分类 |
| dueDate | String / null | 截止日期 |
| createdAt | String | 创建时间 |
| updatedAt | String | 更新时间 |
| completedAt | String / null | 完成时间 |

### categories

`id`、`name`、`color`、`createdAt`、`updatedAt`

删除分类时不删除关联任务，将其 `categoryId` 置为 `null`。

### subtasks

| 字段 | 类型 | 说明 |
|---|---|---|
| id | String | 唯一标识 |
| taskId | String | 所属任务，任务删除时级联删除 |
| title | String | 子任务标题，必填 |
| done | Boolean | 是否完成 |
| order | Number | 同一任务内的排序值 |
| createdAt | String | 创建时间 |
| updatedAt | String | 更新时间 |

### settings

key/value 方式：主题、默认视图、默认排序等用户偏好。

### 数据库注意事项

- 任务 `id` 设为主键，常用查询字段设索引。
- 使用 Dexie 版本管理数据库结构。
- 删除操作提供确认或撤销机制。
- 导入数据前校验 JSON 格式和版本。
- 统一日期存储格式，避免时区导致日期偏移。

## Agent Skills

| Skill | 用途 | 使用时机 |
|---|---|---|
| frontend-design | 前端页面设计和视觉效果 | 布局、Dashboard、侧边栏、任务卡片、表单弹窗、设置页、视觉优化 |
| web-design-guidelines | 设计规范和体验审查 | 页面完成后做整体、响应式、手机端、交互、可访问性、一致性检查 |

frontend-design 负责设计和实现，web-design-guidelines 负责检查和改进。

## 开发阶段

1. 环境初始化
2. 前端 UI 设计（最高优先级，暂不接入 IndexedDB）
3. 后续阶段见项目开发指南

## 命令

```bash
npm run dev      # 启动开发服务器
npm run build    # 生产构建
npm run preview  # 预览构建产物
```
