export interface CommonResult<T = unknown> {
  code?: number | string
  message?: string
  data?: T
  [key: string]: unknown
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface LoginResponse {
  token?: string
  tokenHead?: string
}

export interface AdminProfile {
  username?: string
  icon?: string
  roles?: string[]
  menus?: unknown[]
  [key: string]: unknown
}

export interface QueryParams {
  [key: string]: string | number | boolean | null | undefined
}

export type ColumnType = 'text' | 'image' | 'status' | 'money' | 'datetime' | 'tag'

export interface ColumnConfig {
  prop: string
  label: string
  minWidth?: number
  width?: number
  type?: ColumnType
}

export interface ResourceMeta {
  title: string
  description: string
  endpoint: string
  searchParam?: string
  columns: ColumnConfig[]
}

export interface PageResult<T> {
  pageNum?: number
  pageSize?: number
  totalPage?: number
  total?: number
  list?: T[]
}

export interface ProductQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  keyword?: string
  productSn?: string
  publishStatus?: number
  verifyStatus?: number
  brandId?: number
  productCategoryId?: number
  orderBy?: string
  orderType?: 'asc' | 'desc'
}

export interface ProductRecord {
  id?: number
  brandId?: number
  brandName?: string
  productCategoryId?: number
  productCategoryName?: string
  productAttributeCategoryId?: number
  name?: string
  pic?: string
  productSn?: string
  deleteStatus?: number
  publishStatus?: number
  newStatus?: number
  recommandStatus?: number
  verifyStatus?: number
  sort?: number
  sale?: number
  price?: number | string
  promotionPrice?: number | string
  giftGrowth?: number
  giftPoint?: number
  usePointLimit?: number
  subTitle?: string
  originalPrice?: number | string
  stock?: number
  lowStock?: number
  unit?: string
  weight?: number | string
  previewStatus?: number
  serviceIds?: string
  keywords?: string
  note?: string
  albumPics?: string
  detailTitle?: string
  promotionStartTime?: string
  promotionEndTime?: string
  promotionPerLimit?: number
  promotionType?: number
  createTime?: string
  updateTime?: string
  description?: string
  detailDesc?: string
  detailHtml?: string
  detailMobileHtml?: string
}

export interface SkuStock {
  id?: number
  productId?: number
  skuCode?: string
  price?: number | string
  stock?: number
  lowStock?: number
  pic?: string
  sale?: number
  promotionPrice?: number | string
  lockStock?: number
  spData?: string
}

export interface ProductFormData extends ProductRecord {
  cateParentId?: number
  productLadderList?: unknown[]
  productFullReductionList?: unknown[]
  memberPriceList?: unknown[]
  skuStockList?: SkuStock[]
  productAttributeValueList?: unknown[]
  subjectProductRelationList?: unknown[]
  prefrenceAreaProductRelationList?: unknown[]
}

export interface ProductBrandOption {
  id?: number
  name?: string
}

export interface ProductCategoryOption {
  id?: number
  name?: string
  children?: ProductCategoryOption[]
}

export interface BrandQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  keyword?: string
  showStatus?: number
}

export interface BrandRecord {
  id?: number
  name?: string
  subTitle?: string
  firstLetter?: string
  sort?: number
  factoryStatus?: number
  showStatus?: number
  productCount?: number
  productCommentCount?: number
  logo?: string
  bigPic?: string
  brandStory?: string
}

export interface ProductCategoryQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
}

export interface ProductCategoryRecord {
  id?: number
  parentId?: number
  name?: string
  level?: number
  productCount?: number
  productUnit?: string
  navStatus?: number
  showStatus?: number
  sort?: number
  icon?: string
  keywords?: string
  description?: string
  subTitle?: string
}

export interface ProductCategoryFormData extends ProductCategoryRecord {
  productAttributeIdList?: number[]
}

export interface ProductAttributeRecord {
  id?: number
  productAttributeCategoryId?: number
  name?: string
  selectType?: number
  inputType?: number
  inputList?: string
  sort?: number
  filterType?: number
  searchType?: number
  relatedStatus?: number
  handAddStatus?: number
  type?: number
}

export interface ProductAttributeCategoryItem {
  id?: number
  name?: string
  attributeCount?: number
  paramCount?: number
  productAttributeList?: ProductAttributeRecord[]
}

export interface ProductAttrInfo {
  attributeId?: number
  attributeCategoryId?: number
}

export interface MallUserQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  keyword?: string
  status?: number
}

export interface MallUserRecord {
  id?: number
  memberLevelId?: number
  username?: string
  nickname?: string
  phone?: string
  email?: string
  avatar?: string
  gender?: number
  birthday?: string
  city?: string
  job?: string
  personalizedSignature?: string
  status?: number
  emailVerified?: number
  integration?: number
  growth?: number
  historyIntegration?: number
  sourceType?: number
  luckeyCount?: number
  createTime?: string
  loginTime?: string
}

export interface MemberLevelRecord {
  id?: number
  name?: string
  growthPoint?: number
  defaultStatus?: number
  freeFreightPoint?: number | string
  commentGrowthPoint?: number
  priviledgeFreeFreight?: number
  priviledgeSignIn?: number
  priviledgeComment?: number
  priviledgePromotion?: number
  priviledgeMemberPrice?: number
  priviledgeBirthday?: number
  note?: string
}

export interface BannerQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
}

export interface BannerRecord {
  id?: number
  title?: string
  imageUrl?: string
  linkUrl?: string
  sort?: number
  status?: number
  createTime?: string
  updateTime?: string
}

export interface SysSettingQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  settingKey?: string
  settingName?: string
  type?: number
  status?: number
}

export interface SysSettingRecord {
  id?: number
  settingKey?: string
  settingValue?: string
  settingName?: string
  description?: string
  type?: number
  status?: number
  createTime?: string
  updateTime?: string
}

export interface AdminQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  keyword?: string
}

export interface AdminUserRecord {
  id?: number
  username?: string
  password?: string
  icon?: string
  email?: string
  nickName?: string
  note?: string
  createTime?: string
  loginTime?: string
  status?: number
}

export interface RoleQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  keyword?: string
}

export interface RoleRecord {
  id?: number
  name?: string
  description?: string
  adminCount?: number
  createTime?: string
  status?: number
  sort?: number
}

export interface MenuNode {
  id?: number
  parentId?: number
  title?: string
  level?: number
  sort?: number
  name?: string
  icon?: string
  hidden?: number
  children?: MenuNode[]
}

export interface ResourceRecord {
  id?: number
  createTime?: string
  name?: string
  url?: string
  description?: string
  categoryId?: number
}

export interface ResourceCategoryRecord {
  id?: number
  createTime?: string
  name?: string
  sort?: number
}

export interface EmailTemplateQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  templateName?: string
  triggerScene?: number
  status?: number
}

export interface EmailTemplateRecord {
  id?: number
  templateName?: string
  triggerScene?: number
  subject?: string
  content?: string
  status?: number
  note?: string
  createTime?: string
  updateTime?: string
}

export interface OrderQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  keyword?: string
  orderSn?: string
  receiverKeyword?: string
  status?: number
  startDate?: string
  endDate?: string
  orderBy?: string
  orderDirection?: 'asc' | 'desc'
}

export interface OrderRecord {
  id?: number
  memberId?: number
  orderSn?: string
  createTime?: string
  memberUsername?: string
  totalAmount?: number | string
  payAmount?: number | string
  freightAmount?: number | string
  promotionAmount?: number | string
  integrationAmount?: number | string
  couponAmount?: number | string
  discountAmount?: number | string
  payType?: number
  sourceType?: number
  status?: number
  orderType?: number
  deliveryCompany?: string
  deliverySn?: string
  receiverName?: string
  receiverPhone?: string
  receiverPostCode?: string
  receiverProvince?: string
  receiverCity?: string
  receiverRegion?: string
  receiverDetailAddress?: string
  note?: string
  paymentTime?: string
  deliveryTime?: string
  receiveTime?: string
  modifyTime?: string
  refundId?: number
  refundStatus?: RefundStatus
}

export interface OrderItem {
  id?: number
  productId?: number
  productPic?: string
  productName?: string
  productBrand?: string
  productSn?: string
  productPrice?: number | string
  productQuantity?: number
  productAttr?: string
  realAmount?: number | string
}

export interface OrderHistory {
  id?: number
  orderId?: number
  operateMan?: string
  createTime?: string
  orderStatus?: number
  note?: string
}

export interface OrderDetail extends OrderRecord {
  orderItemList?: OrderItem[]
  historyList?: OrderHistory[]
}

export interface DeliveryParam {
  deliveryCompany: string
  deliverySn: string
}

export interface PaymentConfirmParam {
  orderId: number
  payType?: number
  paymentTime?: string
  note?: string
}

export interface OrderNoteParam {
  id: number
  note: string
  status: number
}

export interface ReceiverInfoParam {
  orderId: number
  receiverName?: string
  receiverPhone?: string
  receiverPostCode?: string
  receiverProvince?: string
  receiverCity?: string
  receiverRegion?: string
  receiverDetailAddress?: string
  status: number
}

export interface MoneyInfoParam {
  orderId: number
  freightAmount?: number | string
  discountAmount?: number | string
  status: number
}

export type RefundStatus =
  | 'PENDING_AUDIT'
  | 'APPROVED'
  | 'REJECTED'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'FAILED'
  | 'CANCELLED'
  | 'PARTIAL_SUCCESS'

export interface RefundQueryParams extends QueryParams {
  pageNum: number
  pageSize: number
  status?: RefundStatus
  startDate?: string
  endDate?: string
  memberUsername?: string
  orderSn?: string
  refundSn?: string
  orderId?: number
}

export interface RefundRequest {
  id?: number
  refundSn?: string
  orderId?: number
  orderSn?: string
  paymentRecordId?: number
  memberId?: number
  memberUsername?: string
  refundAmount?: number | string
  refundReason?: string
  status?: RefundStatus
  applyTime?: string
  auditTime?: string
  auditorId?: number
  auditorName?: string
  auditNote?: string
  thirdPartyRefundId?: string
  refundTime?: string
  createTime?: string
  updateTime?: string
}

export interface RefundAuditParam {
  refundRequestId: number
  auditStatus: 'APPROVED' | 'REJECTED'
  auditNote?: string
  immediateProcess?: boolean
}
