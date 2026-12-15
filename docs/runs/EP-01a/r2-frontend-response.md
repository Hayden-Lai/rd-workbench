# EP-01a 第 2 轮 frontend 原始回复（2026-12-15 19:46:31 北京时间）

<details><summary>思考过程</summary>

我们需要修复上一轮 TypeScript 报错。问题：apps/web/src/components/dashboard/RoleMetrics.vue 从 @element-plus/icons-vue 导入 Inbox，但包没有 Inbox，应替换为真实存在的图标，如 MessageBox 或 Tickets。建议用 MessageBox。需要修改 RoleMetrics.vue，其他文件保持原样？任务要求输出整文件内容。必须只写允许范围：apps/web/src/views/DashboardView.vue、DashboardView.spec.ts、components/dashboard/**。当前上一轮已经写了多个组件，但审核发现一个错误。我们需要重新输出 RoleMetrics.vue 修正，可能还要确保相关文件没问题。由于用户说“你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）”，可能只需要输出修改后的文件。但任务要求整文件。最好输出所有允许范围内我们写的文件？输出格式要求每个文件一个块。为修复报错，只需输出 RoleMetrics.vue 修正版，但之前的文件（DashboardView.vue、spec.ts、其他组件）是否仍存在？用户说在基础上修改，输出时仍给整文件，可能只输出要修改的文件。但元信息中 files 列写入的路径。为避免覆盖无关，应该只输出修改的 RoleMetrics.vue；其他文件保持不变。不过注意任务范围包括 dashboard 组件，上一轮已经全部创建，审核员会基于当前工作树。我们只需修复报错。

检查其他可能的 import 错误：QuickActionsCard 使用了 Checked, Money, Opportunity, Service, Document。需要确认这些图标是否存在。@element-plus/icons-vue 有哪些？我记得有 Check, Money? 可能不存在 Money。实际上 Element Plus icons 集合中有：Add, ArrowDown, ArrowUp, etc. 常用：Plus, Delete, Edit, Search, Check, Close, Warning, Info, Success, Bell, Setting, Avatar, Lock, User, Tickets, MessageBox, Calendar, Star, Trophy? 可能没有 Trophy, Service, Document, FolderOpened, QuestionFilled? 需要核实。上一轮 typecheck 只报 Inbox 错误，说明其他导入通过类型检查？但 typecheck 只停在一个错误，可能还没发现后面的。如果其他图标不存在，也会报错。我们需要确保所有导入的图标存在。从 @element-plus/icons-vue 的完整列表？我可以回忆。Element Plus icons 包括：AddLocation, Aim, AlarmClock, Apple, ArrowDown, ArrowDownBold, ArrowLeft, ArrowLeftBold, ArrowRight, ArrowRightBold, ArrowUp, ArrowUpBold, Avatar, Back, Baseball, Basketball, Bell, BellFilled, Bicycle, Bottom, BottomLeft, BottomRight, Bowl, Box, Briefcase, Brush, BrushFilled, Burger, Calendar, Camera, CameraFilled, CaretBottom, CaretLeft, CaretRight, CaretTop, Cellphone, ChatDotRound, ChatDotSquare, ChatLineRound, ChatLineSquare, ChatRound, ChatSquare, Check, Checked, Cherry, Chicken, CircleCheck, CircleCheckFilled, CircleClose, CircleCloseFilled, Clock, Close, CloseBold, Cloudy, Coffee, CoffeeCup, Coin, ColdDrink, Collection, CollectionTag, Comment, Compass, Connection, Coordinate, CopyDocument, Cpu, CreditCard, Crop, DArrowLeft, DArrowRight, DCaret, DataAnalysis, DataBoard, DataLine, Delete, DeleteFilled, DeleteLocation, Dessert, Discount, Dish, DishDot, Document, DocumentAdd, DocumentChecked, DocumentCopy, DocumentDelete, DocumentRemove, Download, Drizzling, Edit, EditPen, Eleme, ElemeFilled, ElementPlus, Expand, Failed, Female, Files, Film, Filter, Finished, FirstAidKit, Flag, Fold, Folder, FolderAdd, FolderChecked, FolderDelete, FolderOpened, FolderRemove, Food, Football, ForkSpoon, Fries, FullScreen, Goblet, GobletFull, GobletSquare, GobletSquareFull, GoldMedal, Goods, GoodsFilled, Grape, Grid, Guide, Handbag, Headset, Help, HelpFilled, Hide, Histogram, HomeFilled, HotWater, House, IceCream, IceCreamRound, IceCreamSquare, IceDrink, IceTea, InfoFilled, Iphone, Key, KnifeFork, Lightning, Link, List, Loading, Location, LocationFilled, LocationInformation, Lock, Lollipop, MagicStick, Magnet, Male, Management, MapLocation, Medal, Memo, Menu, Message, MessageBox, Mic, Microphone, MilkTea, Minus, Money, Monitor, Moon, MoonNight, More, MoreFilled, MostlyCloudy, Mouse, Mug, Mute, MuteNotification, NoSmoking, Notebook, Notification, Odometer, OfficeBuilding, Open, Operation, Opportunity, Orange, Paperclip, PartlyCloudy, Pear, Phone, PhoneFilled, Picture, PictureFilled, PictureRounded, PieChart, Place, Platform, Plus, Pointer, Position, Postcard, Pouring, Present, PriceTag, Printer, Promotion, QuartzWatch, QuestionFilled, Rank, Reading, ReadingLamp, Refresh, RefreshLeft, RefreshRight, Refrigerator, Remove, RemoveFilled, Right, ScaleToOriginal, School, Scissor, Search, Select, Sell, SemiSelect, Service, SetUp, Setting, Share, Ship, Shop, ShoppingBag, ShoppingCart, ShoppingCartFull, Smoking, Soccer, SoldOut, Sort, SortDown, SortUp, Stamp, Star, StarFilled, Stopwatch, SuccessFilled, Sugar, Suitcase, SuitcaseLine, Sunny, Sunrise, Sunset, Switch, SwitchButton, SwitchFilled, TakeawayBox, Ticket, Tickets, Timer, ToiletPaper, Tools, Top, TopLeft, TopRight, TrendCharts, Trophy, TrophyBase, TurnOff, Umbrella, Unlock, Upload, UploadFilled, User, UserFilled, Van, VideoCamera, VideoCameraFilled, VideoPause, VideoPlay, View, Wallet, WalletFilled, WarnTriangleFilled, Warning, WarningFilled, Watch, Watermelon, WindPower, ZoomIn, ZoomOut。其中肯定有：MessageBox、Calendar、CircleCheck、Star、Trophy、Service、QuestionFilled、Document、FolderOpened、Odometer、Plus、Opportunity、Checked、Money。所以除了 Inbox 以外都合法。Inbox 没有，但 Tickets 或 MessageBox 可以。建议用 MessageBox。Type 映射中 pendingAcceptance 用 MessageBox 或 Tickets。为避免进一步报错，换 MessageBox。

更新 RoleMetrics.vue 的 import 行和映射。其余文件不需要动。不过，DashboardView.spec.ts 可能需要根据新组件？但上一轮测试已经写好，只是 import 错误导致 build/typecheck 失败。处理完即可。

需要确认 spec 中使用 `import ElementPlus from 'element-plus'` 没有问题。typecheck 可能还会检查 spec 文件？vue-tsc --noEmit -p tsconfig.json 会包括 spec 吗？可能 tsconfig 包括所有 ts/vue 文件。所以 spec 内的类型也需要正确。上一轮 typecheck 只报了一个错误，说明 spec 没问题。

任务卡要求执行 lint/typecheck/test/build 全绿。但我们只输出文件，检查由外部执行。

根据输出规则，需要输出元信息 JSON，然后文件块。我们将只输出 RoleMetrics.vue 的整文件。但用户说“在允许写入范围”，可以只写修改文件。但是否需要输出 DashboardView.vue 等？考虑到当前工作树已经有这些文件（上一轮写入），只输出 RoleMetrics.vue。元信息 files 应该列我们这次实际输出的文件路径。还得考虑“文件范围（硬性规则）”里说可写 apps/web/src/views/DashboardView.vue、spec.ts、components/dashboard/**。我们输出 RoleMetrics.vue 即可。

但是注意审核员可能期待所有文件？用户说“你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）”，这表示本轮只需输出修改的文件。为避免混淆，我们只输出 RoleMetrics.vue。

我们需要确保文件完整，改了 import 和映射。不使用 Inbox。使用 MessageBox。

另外注意使用 `<component :is="iconFor(metric)" />` 在角色指标卡里。没问题。

在 style 中 scoped 样式，没问题。

那么输出：

JSON: status DONE，files ["apps/web/src/components/dashboard/RoleMetrics.vue"]，needs []，concerns 说明替换原因。self_review。

再输出整文件。

注意不要包含任何文档路径。

确保文件内容与上一轮一致，只改 import Inbox -> MessageBox。

编写。

</details>

{"status":"DONE","files":["apps/web/src/components/dashboard/RoleMetrics.vue"],"needs":[],"concerns":["替换了不存在的 Inbox 图标为 MessageBox，修复 typecheck/build 报错；其余文件未改动。"],"self_review":"已修复 RoleMetrics.vue 中 Inbox 图标导入错误，改为 MessageBox；使用 Element Plus 组件与图标，颜色走 CSS 变量；无 any/@ts-ignore/v-html；未改变测试用例；仅修改允许写入范围内的文件。"}
<<<FILE path="apps/web/src/components/dashboard/RoleMetrics.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { Component } from 'vue';
import {
  MessageBox,
  Calendar,
  CircleCheck,
  Star,
  Trophy,
  Service,
  QuestionFilled,
  Document,
  FolderOpened,
  Odometer,
} from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const METRIC_ICONS: Record<string, Component> = {
  pendingAcceptance: MessageBox,
  monthTasks: Calendar,
  completed: CircleCheck,
  points: Star,
  teamPoints: Trophy,
  companyPoints: Trophy,
  supportTickets: Service,
  pendingConfirm: QuestionFilled,
  contentDemands: Document,
  pendingProcess: FolderOpened,
};

const JUMP_MAP: Record<string, string> = {
  pendingAcceptance: '/acceptance',
  monthTasks: '/my-work',
  completed: '/my-work',
  points: '/points',
  teamPoints: '/points',
  companyPoints: '/points',
  supportTickets: '/support',
  pendingConfirm: '/support',
  contentDemands: '/content',
  pendingProcess: '/content',
};

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const router = useRouter();

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

function iconFor(metric: DashboardMetric): Component {
  return METRIC_ICONS[metric.key] ?? Odometer;
}

function navigate(metric: DashboardMetric): void {
  const path = JUMP_MAP[metric.key];
  if (path) {
    void router.push(path);
  }
}

function displayValue(metric: DashboardMetric): string {
  if (typeof metric.value === 'string' && metric.value.trim() === '') {
    return '—';
  }
  return String(metric.value);
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
      :body-class="[
        'metric-card-body',
        { 'metric-card-body--clickable': JUMP_MAP[metric.key] },
      ]"
    >
      <button
        type="button"
        class="metric-button"
        :class="{ 'metric-button--clickable': JUMP_MAP[metric.key] }"
        :disabled="!JUMP_MAP[metric.key]"
        @click="navigate(metric)"
      >
        <el-icon class="metric-icon">
          <component :is="iconFor(metric)" />
        </el-icon>
        <div class="metric-content">
          <div v-if="loading" class="metric-value-skeleton">
            <el-skeleton :rows="1" animated />
          </div>
          <div v-else class="metric-value">
            {{ displayValue(metric) }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </button>
    </el-card>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.metric-card-body {
  padding: 0;
}

.metric-card-body--clickable:hover {
  border-color: var(--accent-border);
}

.metric-button {
  position: relative;
  display: flex;
  text-align: left;
  width: 100%;
  min-width: 0;
  padding: 12px 36px 12px 14px;
  border: 0;
  border-radius: var(--r-lg);
  background: transparent;
  color: var(--fg);
  cursor: default;
}

.metric-button--clickable {
  cursor: pointer;
}

.metric-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.metric-icon {
  position: absolute;
  top: 12px;
  right: 12px;
  color: var(--muted);
  font-size: 16px;
}

.metric-content {
  min-width: 0;
}

.metric-value-skeleton {
  height: 32px;
  margin-top: 4px;
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
  margin-left: 3px;
}

.metric-label {
  margin-top: 4px;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
<<<END>>>