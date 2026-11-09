<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Plus, RefreshCcw, Save, Trash2 } from '@lucide/vue'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import {
  createProduct,
  fetchProductBrands,
  fetchProductCategoryTree,
  fetchProductUpdateInfo,
  updateProduct
} from '@/api/products'
import type {
  ProductBrandOption,
  ProductCategoryOption,
  ProductFormData,
  SkuStock
} from '@/types/api'

type EditableSku = Omit<SkuStock, 'price' | 'promotionPrice'> & {
  price: number
  promotionPrice?: number
  stock: number
  lowStock: number
  lockStock: number
}

type ProductFormState = Omit<
  ProductFormData,
  'price' | 'promotionPrice' | 'originalPrice' | 'weight' | 'skuStockList'
> & {
  name: string
  productSn: string
  price: number
  promotionPrice?: number
  originalPrice?: number
  weight?: number
  stock: number
  lowStock: number
  sort: number
  sale: number
  giftGrowth: number
  giftPoint: number
  usePointLimit: number
  promotionPerLimit: number
  skuStockList: EditableSku[]
}

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const saving = ref(false)
const brands = ref<ProductBrandOption[]>([])
const categories = ref<ProductCategoryOption[]>([])
const categoryPath = ref<number[]>([])
const promotionDateRange = ref<string[]>([])
const memberPriceJson = ref('[]')
const ladderJson = ref('[]')
const fullReductionJson = ref('[]')
const attributeValueJson = ref('[]')
const subjectRelationJson = ref('[]')
const prefrenceRelationJson = ref('[]')

const productId = computed(() => Number(route.params.id))
const isEdit = computed(() => Number.isFinite(productId.value))
const brandOptions = computed(() =>
  brands.value.filter(
    (brand): brand is ProductBrandOption & { id: number } => typeof brand.id === 'number'
  )
)

const promotionOptions = [
  { label: '无促销', value: 0 },
  { label: '单品促销价', value: 1 },
  { label: '会员价', value: 2 },
  { label: '阶梯价格', value: 3 },
  { label: '满减价格', value: 4 },
  { label: '限时购', value: 5 }
]

const form = ref<ProductFormState>(createEmptyForm())

function createDefaultSku(): EditableSku {
  return {
    skuCode: '',
    price: 0,
    stock: 0,
    lowStock: 0,
    lockStock: 0,
    pic: '',
    promotionPrice: undefined,
    spData: ''
  }
}

function createEmptyForm(): ProductFormState {
  return {
    name: '',
    productSn: '',
    brandId: undefined,
    brandName: '',
    productCategoryId: undefined,
    productCategoryName: '',
    productAttributeCategoryId: undefined,
    pic: '',
    albumPics: '',
    subTitle: '',
    description: '',
    keywords: '',
    note: '',
    unit: '件',
    price: 0,
    originalPrice: undefined,
    promotionPrice: undefined,
    stock: 0,
    lowStock: 0,
    weight: undefined,
    sort: 0,
    sale: 0,
    publishStatus: 0,
    newStatus: 0,
    recommandStatus: 0,
    verifyStatus: 0,
    previewStatus: 0,
    deleteStatus: 0,
    serviceIds: '',
    giftGrowth: 0,
    giftPoint: 0,
    usePointLimit: 0,
    promotionType: 0,
    promotionPerLimit: 0,
    detailTitle: '',
    detailDesc: '',
    detailHtml: '',
    detailMobileHtml: '',
    skuStockList: [createDefaultSku()]
  }
}

function toNumber(value: unknown, fallback = 0) {
  const numberValue = Number(value ?? fallback)
  return Number.isFinite(numberValue) ? numberValue : fallback
}

function toOptionalNumber(value: unknown) {
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : undefined
}

function formatJson(value: unknown) {
  if (!value) {
    return '[]'
  }
  return JSON.stringify(value, null, 2)
}

function parseJsonArray(value: string, label: string): unknown[] {
  const text = value.trim()
  if (!text) {
    return []
  }
  const parsed = JSON.parse(text)
  if (!Array.isArray(parsed)) {
    throw new Error(`${label} 必须是 JSON 数组`)
  }
  return parsed
}

function findCategoryById(list: ProductCategoryOption[], id?: number): ProductCategoryOption | null {
  if (!id) {
    return null
  }
  for (const item of list) {
    if (item.id === id) {
      return item
    }
    const matched = findCategoryById(item.children || [], id)
    if (matched) {
      return matched
    }
  }
  return null
}

function findCategoryPath(list: ProductCategoryOption[], id?: number, parents: number[] = []): number[] {
  if (!id) {
    return []
  }
  for (const item of list) {
    const nextPath = item.id ? [...parents, item.id] : parents
    if (item.id === id) {
      return nextPath
    }
    const matched = findCategoryPath(item.children || [], id, nextPath)
    if (matched.length) {
      return matched
    }
  }
  return []
}

function selectedBrandName() {
  return brands.value.find(item => item.id === form.value.brandId)?.name || form.value.brandName || ''
}

function selectedCategoryName() {
  const id = categoryPath.value[categoryPath.value.length - 1] || form.value.productCategoryId
  return findCategoryById(categories.value, id)?.name || form.value.productCategoryName || ''
}

function normalizeSkuList(list?: SkuStock[]): EditableSku[] {
  if (!list?.length) {
    return [createDefaultSku()]
  }
  return list.map(item => ({
    ...item,
    price: toNumber(item.price),
    stock: toNumber(item.stock),
    lowStock: toNumber(item.lowStock),
    lockStock: toNumber(item.lockStock),
    promotionPrice: toOptionalNumber(item.promotionPrice)
  }))
}

function applyLoadedProduct(data: ProductFormData) {
  form.value = {
    ...createEmptyForm(),
    ...data,
    name: data.name || '',
    productSn: data.productSn || '',
    price: toNumber(data.price),
    originalPrice: toOptionalNumber(data.originalPrice),
    promotionPrice: toOptionalNumber(data.promotionPrice),
    weight: toOptionalNumber(data.weight),
    stock: toNumber(data.stock),
    lowStock: toNumber(data.lowStock),
    sort: toNumber(data.sort),
    sale: toNumber(data.sale),
    giftGrowth: toNumber(data.giftGrowth),
    giftPoint: toNumber(data.giftPoint),
    usePointLimit: toNumber(data.usePointLimit),
    promotionPerLimit: toNumber(data.promotionPerLimit),
    skuStockList: normalizeSkuList(data.skuStockList)
  }
  categoryPath.value = findCategoryPath(categories.value, data.productCategoryId)
  promotionDateRange.value =
    data.promotionStartTime && data.promotionEndTime
      ? [data.promotionStartTime, data.promotionEndTime]
      : []
  memberPriceJson.value = formatJson(data.memberPriceList)
  ladderJson.value = formatJson(data.productLadderList)
  fullReductionJson.value = formatJson(data.productFullReductionList)
  attributeValueJson.value = formatJson(data.productAttributeValueList)
  subjectRelationJson.value = formatJson(data.subjectProductRelationList)
  prefrenceRelationJson.value = formatJson(data.prefrenceAreaProductRelationList)
}

async function loadOptions() {
  const [brandResult, categoryResult] = await Promise.all([
    fetchProductBrands(),
    fetchProductCategoryTree()
  ])
  brands.value = brandResult.data?.list || []
  categories.value = categoryResult.data || []
}

async function load() {
  loading.value = true

  try {
    await loadOptions()
    if (isEdit.value) {
      const result = await fetchProductUpdateInfo(productId.value)
      applyLoadedProduct(result.data || {})
    }
  } finally {
    loading.value = false
  }
}

function goBack() {
  void router.push('/catalog/products')
}

function refresh() {
  void load()
}

function addSku() {
  form.value.skuStockList.push({
    ...createDefaultSku(),
    price: form.value.price,
    stock: form.value.stock,
    lowStock: form.value.lowStock
  })
}

function removeSku(index: number) {
  if (form.value.skuStockList.length === 1) {
    ElMessage.warning('至少保留一个 SKU')
    return
  }
  form.value.skuStockList.splice(index, 1)
}

function validateForm() {
  if (!form.value.name.trim()) {
    ElMessage.warning('请填写商品名称')
    return false
  }
  if (!form.value.productSn.trim()) {
    ElMessage.warning('请填写商品货号')
    return false
  }
  if (!form.value.brandId) {
    ElMessage.warning('请选择品牌')
    return false
  }
  if (!categoryPath.value.length) {
    ElMessage.warning('请选择商品分类')
    return false
  }
  if (!form.value.skuStockList.length) {
    ElMessage.warning('请至少添加一个 SKU')
    return false
  }
  return true
}

function buildPayload(): ProductFormData {
  const productCategoryId = categoryPath.value[categoryPath.value.length - 1]
  return {
    ...form.value,
    productCategoryId,
    brandName: selectedBrandName(),
    productCategoryName: selectedCategoryName(),
    promotionStartTime: promotionDateRange.value[0],
    promotionEndTime: promotionDateRange.value[1],
    skuStockList: form.value.skuStockList.map(item => ({
      ...item,
      price: item.price,
      promotionPrice: item.promotionPrice,
      stock: item.stock,
      lowStock: item.lowStock,
      lockStock: item.lockStock
    })),
    memberPriceList: parseJsonArray(memberPriceJson.value, '会员价格'),
    productLadderList: parseJsonArray(ladderJson.value, '阶梯价格'),
    productFullReductionList: parseJsonArray(fullReductionJson.value, '满减价格'),
    productAttributeValueList: parseJsonArray(attributeValueJson.value, '商品属性'),
    subjectProductRelationList: parseJsonArray(subjectRelationJson.value, '专题关系'),
    prefrenceAreaProductRelationList: parseJsonArray(prefrenceRelationJson.value, '优选专区关系')
  }
}

async function save() {
  if (!validateForm()) {
    return
  }

  saving.value = true

  try {
    const payload = buildPayload()
    if (isEdit.value) {
      await updateProduct(productId.value, payload)
      ElMessage.success('商品已更新')
    } else {
      await createProduct(payload)
      ElMessage.success('商品已创建')
    }
    goBack()
  } catch (error) {
    if (error instanceof SyntaxError) {
      ElMessage.error('高级配置 JSON 格式错误')
    } else if (error instanceof Error) {
      ElMessage.error(error.message)
    } else {
      throw error
    }
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Product</p>
        <h2>{{ isEdit ? '编辑商品' : '新增商品' }}</h2>
        <p class="heading-description">维护商品基础资料、价格库存、状态、详情内容、SKU 和高级关联参数。</p>
      </div>
      <div class="heading-actions">
        <el-button @click="goBack">
          <ArrowLeft :size="16" />
          <span>返回</span>
        </el-button>
        <el-button v-if="isEdit" @click="refresh">
          <RefreshCcw :size="16" />
          <span>刷新</span>
        </el-button>
        <el-button type="primary" :loading="saving" @click="save">
          <Save :size="16" />
          <span>保存</span>
        </el-button>
      </div>
    </div>

    <div v-loading="loading" class="page-stack">
      <section class="content-panel">
        <div class="panel-title">
          <h3>基础信息</h3>
        </div>
        <el-form label-width="108px">
          <div class="form-grid">
            <el-form-item label="商品名称" required>
              <el-input v-model="form.name" placeholder="Enter product name" />
            </el-form-item>
            <el-form-item label="商品货号" required>
              <el-input v-model="form.productSn" placeholder="Enter product SKU" />
            </el-form-item>
            <el-form-item label="品牌" required>
              <el-select v-model="form.brandId" filterable placeholder="Select brand" class="full-control">
                <el-option
                  v-for="brand in brandOptions"
                  :key="brand.id"
                  :label="brand.name || String(brand.id)"
                  :value="brand.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="商品分类" required>
              <el-cascader
                v-model="categoryPath"
                :options="categories"
                :props="{ value: 'id', label: 'name', children: 'children', checkStrictly: true }"
                clearable
                filterable
                class="full-control"
              />
            </el-form-item>
            <el-form-item label="副标题">
              <el-input v-model="form.subTitle" placeholder="Enter subtitle" />
            </el-form-item>
            <el-form-item label="关键字">
              <el-input v-model="form.keywords" placeholder="Enter keywords" />
            </el-form-item>
            <el-form-item label="主图 URL">
              <el-input v-model="form.pic" placeholder="Enter main image URL" />
            </el-form-item>
            <el-form-item label="画册 URL">
              <el-input v-model="form.albumPics" placeholder="Separate multiple images with commas" />
            </el-form-item>
          </div>
          <el-form-item label="商品描述">
            <el-input v-model="form.description" type="textarea" :rows="3" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="form.note" type="textarea" :rows="2" />
          </el-form-item>
        </el-form>
      </section>

      <section class="content-panel">
        <div class="panel-title">
          <h3>价格与库存</h3>
        </div>
        <el-form label-width="108px">
          <div class="form-grid">
            <el-form-item label="销售价" required>
              <el-input-number v-model="form.price" :min="0" :precision="2" :controls="false" class="full-control" />
            </el-form-item>
            <el-form-item label="市场价">
              <el-input-number v-model="form.originalPrice" :min="0" :precision="2" :controls="false" class="full-control" />
            </el-form-item>
            <el-form-item label="促销价">
              <el-input-number v-model="form.promotionPrice" :min="0" :precision="2" :controls="false" class="full-control" />
            </el-form-item>
            <el-form-item label="库存">
              <el-input-number v-model="form.stock" :min="0" :precision="0" class="full-control" />
            </el-form-item>
            <el-form-item label="预警库存">
              <el-input-number v-model="form.lowStock" :min="0" :precision="0" class="full-control" />
            </el-form-item>
            <el-form-item label="单位">
              <el-input v-model="form.unit" />
            </el-form-item>
            <el-form-item label="重量">
              <el-input-number v-model="form.weight" :min="0" :precision="2" :controls="false" class="full-control" />
            </el-form-item>
            <el-form-item label="排序">
              <el-input-number v-model="form.sort" :precision="0" class="full-control" />
            </el-form-item>
          </div>
        </el-form>
      </section>

      <section class="content-panel">
        <div class="panel-title">
          <h3>状态与促销</h3>
        </div>
        <el-form label-width="108px">
          <div class="form-grid">
            <el-form-item label="上架">
              <el-switch v-model="form.publishStatus" :active-value="1" :inactive-value="0" />
            </el-form-item>
            <el-form-item label="新品">
              <el-switch v-model="form.newStatus" :active-value="1" :inactive-value="0" />
            </el-form-item>
            <el-form-item label="推荐">
              <el-switch v-model="form.recommandStatus" :active-value="1" :inactive-value="0" />
            </el-form-item>
            <el-form-item label="审核通过">
              <el-switch v-model="form.verifyStatus" :active-value="1" :inactive-value="0" />
            </el-form-item>
            <el-form-item label="预告商品">
              <el-switch v-model="form.previewStatus" :active-value="1" :inactive-value="0" />
            </el-form-item>
            <el-form-item label="促销类型">
              <el-select v-model="form.promotionType" class="full-control">
                <el-option v-for="item in promotionOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="促销时间">
              <el-date-picker
                v-model="promotionDateRange"
                type="datetimerange"
                value-format="YYYY-MM-DD HH:mm:ss"
                start-placeholder="Start time"
                end-placeholder="End time"
                range-separator="to"
                class="full-control"
              />
            </el-form-item>
            <el-form-item label="限购数量">
              <el-input-number v-model="form.promotionPerLimit" :min="0" :precision="0" class="full-control" />
            </el-form-item>
            <el-form-item label="服务编号">
              <el-input v-model="form.serviceIds" placeholder="For example 1,2,3" />
            </el-form-item>
          </div>
        </el-form>
      </section>

      <section class="content-panel">
        <div class="panel-title panel-title-row">
          <h3>SKU 库存</h3>
          <el-button type="primary" @click="addSku">
            <Plus :size="16" />
            <span>添加 SKU</span>
          </el-button>
        </div>
        <el-table :data="form.skuStockList" border class="resource-table">
          <el-table-column label="SKU 编码" min-width="150">
            <template #default="{ row }">
              <el-input v-model="row.skuCode" placeholder="Leave blank to auto-generate" />
            </template>
          </el-table-column>
          <el-table-column label="价格" width="130">
            <template #default="{ row }">
              <el-input-number v-model="row.price" :min="0" :precision="2" :controls="false" class="full-control" />
            </template>
          </el-table-column>
          <el-table-column label="库存" width="120">
            <template #default="{ row }">
              <el-input-number v-model="row.stock" :min="0" :precision="0" class="full-control" />
            </template>
          </el-table-column>
          <el-table-column label="预警" width="120">
            <template #default="{ row }">
              <el-input-number v-model="row.lowStock" :min="0" :precision="0" class="full-control" />
            </template>
          </el-table-column>
          <el-table-column label="促销价" width="130">
            <template #default="{ row }">
              <el-input-number v-model="row.promotionPrice" :min="0" :precision="2" :controls="false" class="full-control" />
            </template>
          </el-table-column>
          <el-table-column label="图片 URL" min-width="170">
            <template #default="{ row }">
              <el-input v-model="row.pic" />
            </template>
          </el-table-column>
          <el-table-column label="销售属性 JSON" min-width="190">
            <template #default="{ row }">
              <el-input v-model="row.spData" placeholder='For example [{"key":"Spec","value":"Default"}]' />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="86" fixed="right">
            <template #default="{ $index }">
              <el-button size="small" type="danger" @click="removeSku($index)">
                <Trash2 :size="14" />
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </section>

      <section class="content-panel">
        <div class="panel-title">
          <h3>详情内容</h3>
        </div>
        <el-form label-width="108px">
          <el-form-item label="详情标题">
            <el-input v-model="form.detailTitle" />
          </el-form-item>
          <el-form-item label="详情描述">
            <el-input v-model="form.detailDesc" type="textarea" :rows="3" />
          </el-form-item>
          <el-form-item label="网页详情 HTML">
            <el-input v-model="form.detailHtml" type="textarea" :rows="6" />
          </el-form-item>
          <el-form-item label="移动端详情">
            <el-input v-model="form.detailMobileHtml" type="textarea" :rows="6" />
          </el-form-item>
        </el-form>
      </section>

      <section class="content-panel">
        <div class="panel-title">
          <h3>高级关联参数</h3>
        </div>
        <el-form label-width="128px">
          <el-form-item label="会员价格">
            <el-input v-model="memberPriceJson" type="textarea" :rows="4" />
          </el-form-item>
          <el-form-item label="阶梯价格">
            <el-input v-model="ladderJson" type="textarea" :rows="4" />
          </el-form-item>
          <el-form-item label="满减价格">
            <el-input v-model="fullReductionJson" type="textarea" :rows="4" />
          </el-form-item>
          <el-form-item label="商品属性值">
            <el-input v-model="attributeValueJson" type="textarea" :rows="4" />
          </el-form-item>
          <el-form-item label="专题关系">
            <el-input v-model="subjectRelationJson" type="textarea" :rows="3" />
          </el-form-item>
          <el-form-item label="优选专区关系">
            <el-input v-model="prefrenceRelationJson" type="textarea" :rows="3" />
          </el-form-item>
        </el-form>
      </section>
    </div>
  </section>
</template>
