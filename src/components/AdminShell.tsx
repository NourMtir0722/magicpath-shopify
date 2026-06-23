import { useState, type ReactNode } from 'react';
type NavItem = {
  label: string;
  icon: string;
  selected?: boolean;
  indent?: boolean;
};
const colors = {
  topbar: '#1A1A1A',
  topbarInset: '#303030',
  page: '#F1F1F1',
  nav: '#EBEBEB',
  surface: '#FFFFFF',
  surfaceHover: '#F7F7F7',
  border: '#E3E3E3',
  text: '#303030',
  subdued: '#616161',
  muted: '#B5B5B5',
  icon: '#4A4A4A',
  primary: '#303030',
  primaryHover: '#1A1A1A',
  link: '#005BD3',
  attentionBg: '#FFEB78',
  attentionText: '#4F4700',
  warningBg: '#FFD6A4',
  warningText: '#5E4200',
  infoBg: '#D5EBFF',
  infoText: '#003A5A',
  neutralBg: '#F1F1F1',
  neutralText: '#616161'
};
const iconPaths: Record<string, string> = {
  SearchIcon: '<path d="M8.5 14.5a6 6 0 1 1 4.243-1.757l3.257 3.257-1.414 1.414-3.257-3.257A5.974 5.974 0 0 1 8.5 14.5Zm0-2a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/>',
  EyeIcon: '<path d="M10 5c4 0 6.6 3.4 7.5 5-.9 1.6-3.5 5-7.5 5s-6.6-3.4-7.5-5C3.4 8.4 6 5 10 5Zm0 2C7.4 7 5.5 8.8 4.8 10c.7 1.2 2.6 3 5.2 3s4.5-1.8 5.2-3C14.5 8.8 12.6 7 10 7Zm0 1.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4Z"/>',
  SparkIcon: '<path d="m10 2 1.2 4.3L15.5 7.5l-4.3 1.2L10 13 8.8 8.7 4.5 7.5l4.3-1.2L10 2Zm5 8  .8 2.7 2.7.8-2.7.8L15 17l-.8-2.7-2.7-.8 2.7-.8L15 10ZM5 12l.6 2 2 .6-2 .6L5 17l-.6-1.8-1.9-.6 1.9-.6L5 12Z"/>',
  NotificationIcon: '<path d="M10 18a2.4 2.4 0 0 0 2.35-2h-4.7A2.4 2.4 0 0 0 10 18Zm6-5.5V9a6 6 0 1 0-12 0v3.5L2.8 14v1.5h14.4V14L16 12.5ZM6 12V9a4 4 0 1 1 8 0v3l.5.6h-9L6 12Z"/>',
  HomeIcon: '<path d="M12 14h-2a1 1 0 0 1-1-1v-2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v2.5a1 1 0 0 1-1 1h-2a2 2 0 0 1-2-2v-4.257c0-.796.316-1.56.879-2.122l3.707-3.707c.78-.78 2.047-.78 2.828 0l3.707 3.707a3 3 0 0 1 .879 2.122v4.257a2 2 0 0 1-2 2"></path>',
  OrderIcon: '<path fill-rule="evenodd" d="M2.255 3.847a2.75 2.75 0 0 1 2.72-2.347h6.05a2.75 2.75 0 0 1 2.72 2.347l.66 4.46q.095.638.095 1.282v1.661a3.25 3.25 0 0 1-3.25 3.25h-6.5a3.25 3.25 0 0 1-3.25-3.25v-1.66q0-.645.094-1.283zm2.72-.847a1.25 1.25 0 0 0-1.236 1.067l-.583 3.933h2.484c.538 0 1.015.344 1.185.855l.159.474a.25.25 0 0 0 .237.171h1.558a.25.25 0 0 0 .237-.17l.159-.475a1.25 1.25 0 0 1 1.185-.855h2.484l-.583-3.933a1.25 1.25 0 0 0-1.236-1.067z"></path>',
  ProductIcon: '<path d="M11 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2"></path><path fill-rule="evenodd" d="M9.276 1.5c-1.02 0-1.994.415-2.701 1.149l-4.254 4.417a2.75 2.75 0 0 0 .036 3.852l2.898 2.898a2.5 2.5 0 0 0 3.502.033l4.747-4.571a3.25 3.25 0 0 0 .996-2.341v-2.187a3.25 3.25 0 0 0-3.25-3.25zm-1.62 2.19a2.24 2.24 0 0 1 1.62-.69h1.974c.966 0 1.75.784 1.75 1.75v2.187c0 .475-.194.93-.536 1.26l-4.747 4.572a1 1 0 0 1-1.401-.014l-2.898-2.898a1.25 1.25 0 0 1-.016-1.75l4.253-4.418Z"></path>',
  CustomerIcon: '<path d="M4.5 4.5a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0"></path><path d="M2.516 12.227a6.273 6.273 0 0 1 10.968 0l.437.786a1.338 1.338 0 0 1-1.17 1.987h-9.502a1.338 1.338 0 0 1-1.17-1.987z"></path>',
  GrowthIcon: '<path d="M2.5 9.5a5.5 5.5 0 0 1 7.434-5.15l.456-.981q.094-.202.234-.36a7 7 0 0 0-8.766 9.851.75.75 0 1 0 1.315-.72 5.5 5.5 0 0 1-.673-2.64"></path><path d="m13.084 4.689-.695 1.496a5.48 5.48 0 0 1 1.111 3.315c0 .958-.244 1.857-.673 2.64a.75.75 0 1 0 1.315.721 7 7 0 0 0 .858-3.361 6.97 6.97 0 0 0-1.916-4.811"></path><path fill-rule="evenodd" d="M8 14a2 2 0 0 0 1.485-3.34l2.945-6.344a.75.75 0 1 0-1.36-.632l-2.935 6.32-.135-.004a2 2 0 1 0 0 4m0-1.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1"></path>',
  DiscountIcon: '<path fill-rule="evenodd" d="M9.527 1.327c-.6-1.306-2.455-1.306-3.054 0a1.68 1.68 0 0 1-2.112.874c-1.347-.5-2.66.813-2.16 2.16a1.68 1.68 0 0 1-.874 2.112c-1.306.6-1.306 2.455 0 3.054a1.68 1.68 0 0 1 .874 2.112c-.5 1.347.813 2.659 2.16 2.16a1.68 1.68 0 0 1 2.112.874c.6 1.306 2.455 1.306 3.054 0a1.68 1.68 0 0 1 2.112-.874c1.347.499 2.66-.813 2.16-2.16a1.68 1.68 0 0 1 .874-2.112c1.306-.6 1.306-2.455 0-3.054a1.68 1.68 0 0 1-.874-2.112c.5-1.347-.813-2.66-2.16-2.16a1.68 1.68 0 0 1-2.112-.874m-2.527 4.923a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3.53.53-4 4a.749.749 0 1 1-1.06-1.06l4-4a.749.749 0 1 1 1.06 1.06m.47 3.47a1 1 0 1 1-2 0 1 1 0 0 1 2 0"></path>',
  ContentIcon: '<path d="M10 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2"></path><path fill-rule="evenodd" d="M5.42 1.5h5.16c.535 0 .98 0 1.345.03.38.03.736.098 1.073.27.518.263.939.684 1.202 1.202.172.337.24.693.27 1.073.03.365.03.81.03 1.345v1.91c0 .535 0 .98-.03 1.345-.03.38-.098.736-.27 1.073a2.74 2.74 0 0 1-1.201 1.202c-.338.172-.694.24-1.074.27a6 6 0 0 1-.288.017.7.7 0 0 1-.137.013h-6.08c-.535 0-.98 0-1.345-.03-.38-.03-.736-.098-1.073-.27a2.75 2.75 0 0 1-1.047-.934.75.75 0 0 1-.176-.31c-.157-.324-.22-.667-.25-1.031-.029-.365-.029-.81-.029-1.345v-1.91c0-.535 0-.98.03-1.345.03-.38.098-.736.27-1.073a2.74 2.74 0 0 1 1.202-1.202c.337-.172.693-.24 1.073-.27.365-.03.81-.03 1.345-.03m7.58 5.8-.001.533-.135-.192a1.75 1.75 0 0 0-2.778-.116l-1.086 1.303-2.411-2.893a1.75 1.75 0 0 0-2.68-.01l-.909 1.073v-1.548c0-.572 0-.957.025-1.253.023-.287.065-.424.111-.514.12-.236.311-.427.547-.547.09-.046.227-.088.514-.111.296-.024.68-.025 1.253-.025h5.1c.572 0 .957 0 1.252.025.288.023.425.065.516.111.235.12.426.311.546.547.046.09.088.227.111.514.024.296.025.68.025 1.253z"></path><path d="M2 13.75a.75.75 0 0 1 .75-.75h5.5a.75.75 0 0 1 0 1.5h-5.5a.75.75 0 0 1-.75-.75"></path><path d="M10.75 13a.75.75 0 0 0 0 1.5h2.5a.75.75 0 0 0 0-1.5z"></path>',
  MarketIcon: '<path d="M1 8a7 7 0 0 1 12.584-4.222 2 2 0 0 0-2.327 1.806 3.5 3.5 0 0 0-1.862 2.166h-1.395a1.255 1.255 0 0 1-.764-2.248l.462-.357a.89.89 0 0 0 .347-.707v-.04c0-.747.606-1.353 1.353-1.353h.057c.193 0 .37-.069.509-.184a5.5 5.5 0 0 0-6.945 2.804l1.89 1.89c.378.379.591.892.591 1.427v.518a1 1 0 0 0 1 1 1.5 1.5 0 0 1 1.5 1.5v1.5q.647-.002 1.253-.143c.029.546.277 1.035.658 1.379a7 7 0 0 1-8.911-6.736"></path><path d="M13.25 5a.75.75 0 0 1 .75.75v.75h.75a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 0 0 1.5h.5a2.25 2.25 0 0 1 .25 4.486v.264a.75.75 0 0 1-1.5 0v-.25h-.75a.75.75 0 0 1 0-1.5h2a.75.75 0 0 0 0-1.5h-.5a2.25 2.25 0 0 1-.25-4.486v-.764a.75.75 0 0 1 .75-.75"></path>',
  AnalyticsIcon: '<path d="M7.971 2c-.204 0-.344 0-.465.024a1.25 1.25 0 0 0-.982.982c-.024.121-.024.26-.024.465v9.058c0 .204 0 .344.024.465.099.496.486.883.982.982.121.024.26.024.465.024h.058c.204 0 .344 0 .465-.024a1.25 1.25 0 0 0 .982-.982c.024-.121.024-.26.024-.465v-9.058c0-.204 0-.344-.024-.465a1.25 1.25 0 0 0-.982-.982c-.121-.024-.26-.024-.465-.024z"></path><path d="M3.471 7.5c-.204 0-.344 0-.465.024a1.25 1.25 0 0 0-.982.982c-.024.121-.024.26-.024.465v3.558c0 .204 0 .344.024.465.099.496.486.883.982.982.121.024.26.024.465.024h.058c.204 0 .344 0 .465-.024a1.25 1.25 0 0 0 .982-.982c.024-.121.024-.26.024-.465v-3.558c0-.204 0-.344-.024-.465a1.25 1.25 0 0 0-.982-.982c-.121-.024-.26-.024-.465-.024z"></path><path d="M12.471 4.5c-.204 0-.344 0-.465.024a1.25 1.25 0 0 0-.982.982c-.024.121-.024.26-.024.465v6.558c0 .204 0 .344.024.465.099.496.486.883.982.982.121.024.26.024.465.024h.058c.204 0 .344 0 .465-.024a1.25 1.25 0 0 0 .982-.982c.024-.121.024-.26.024-.465v-6.558c0-.204 0-.344-.024-.465a1.25 1.25 0 0 0-.982-.982c-.121-.024-.26-.024-.465-.024z"></path>',
  OnlineStoreIcon: '<path d="M5 11.18v4.445c0 .345.28.625.625.625h2.5v-2.5c0-.69.56-1.25 1.25-1.25h1.25c.69 0 1.25.56 1.25 1.25v2.5h2.5c.345 0 .625-.28.625-.625V11.18a2.822 2.822 0 0 1-2.813-.975A2.807 2.807 0 0 1 10 11.25a2.807 2.807 0 0 1-2.188-1.045A2.807 2.807 0 0 1 5 11.18ZM7.188 7.5v.938a1.562 1.562 0 1 1-3.125 0V7.5h3.125ZM8.438 8.438V7.5h3.124v.938a1.563 1.563 0 0 1-3.124 0ZM12.813 8.438V7.5h3.124v.938a1.563 1.563 0 0 1-3.124 0ZM4.305 6.25h11.39l-.69-2.073a.625.625 0 0 0-.593-.427H5.588a.625.625 0 0 0-.592.427L4.305 6.25Z"></path><path fill-rule="evenodd" d="M5 0a5 5 0 0 0-5 5v10a5 5 0 0 0 5 5h10a5 5 0 0 0 5-5V5a5 5 0 0 0-5-5H5ZM3.81 3.782A1.875 1.875 0 0 1 5.588 2.5h8.824c.807 0 1.523.516 1.778 1.282l.997 2.992v1.663c0 .833-.362 1.582-.937 2.097v5.091c0 1.035-.84 1.875-1.875 1.875h-8.75a1.875 1.875 0 0 1-1.875-1.875v-5.091a2.805 2.805 0 0 1-.938-2.097V6.774l.998-2.992Z" clip-rule="evenodd"></path>',
  AgenticIcon: '<path d="M4 11.1133C4.41421 11.1133 4.75 11.4491 4.75 11.8633C4.75 12.2775 4.41421 12.6133 4 12.6133C3.58579 12.6133 3.25 12.2775 3.25 11.8633C3.25 11.4491 3.58579 11.1133 4 11.1133Z"></path><path d="M12 11.1133C12.4142 11.1133 12.75 11.4491 12.75 11.8633C12.75 12.2775 12.4142 12.6133 12 12.6133C11.5858 12.6133 11.25 12.2775 11.25 11.8633C11.25 11.4491 11.5858 11.1133 12 11.1133Z"></path><path d="M9.57422 6.35547C9.76328 6.99005 10.3014 7.47165 10.9668 7.58008L11.292 10.2627C10.8277 10.4684 10.471 10.8704 10.3242 11.3633H5.67578C5.52731 10.8649 5.16431 10.4594 4.69238 10.2559L5.0166 7.58301C5.68962 7.48 6.23514 6.99535 6.42578 6.35547H9.57422Z"></path><path d="M4.75 5.10547C5.16421 5.10547 5.5 5.44126 5.5 5.85547C5.5 6.26968 5.16421 6.60547 4.75 6.60547C4.33579 6.60547 4 6.26968 4 5.85547C4 5.44126 4.33579 5.10547 4.75 5.10547Z"></path><path d="M11.25 5.10547C11.6642 5.10547 12 5.44126 12 5.85547C12 6.26968 11.6642 6.60547 11.25 6.60547C10.8358 6.60547 10.5 6.26968 10.5 5.85547C10.5 5.44126 10.8358 5.10547 11.25 5.10547Z"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M12 0C14.2091 0 16 1.79086 16 4V12C16 14.2091 14.2091 16 12 16H4C1.79086 16 0 14.2091 0 12V4C0 1.79086 1.79086 0 4 0H12ZM11.25 4.10547C10.4574 4.10547 9.78951 4.63284 9.57422 5.35547H6.42578C6.21049 4.63284 5.54258 4.10547 4.75 4.10547C3.7835 4.10547 3 4.88897 3 5.85547C3 6.56314 3.42102 7.17056 4.02539 7.44629L3.69922 10.1396C2.87609 10.2823 2.25 10.9994 2.25 11.8633C2.25 12.8298 3.0335 13.6133 4 13.6133C4.79258 13.6133 5.46049 13.0859 5.67578 12.3633H10.3242C10.5395 13.0859 11.2074 13.6133 12 13.6133C12.9665 13.6133 13.75 12.8298 13.75 11.8633C13.75 10.9936 13.1154 10.2736 12.2842 10.1377L11.959 7.4541C12.5719 7.18188 13 6.56934 13 5.85547C13 4.88897 12.2165 4.10547 11.25 4.10547ZM8 1.88672C7.09834 1.88672 6.36739 2.61792 6.36719 3.51953V3.57422C6.36739 3.85019 6.59117 4.07422 6.86719 4.07422C7.14321 4.07422 7.36699 3.85019 7.36719 3.57422V3.51953C7.36739 3.17021 7.65063 2.88672 8 2.88672C8.34937 2.88672 8.63261 3.17021 8.63281 3.51953V3.57422C8.63301 3.85019 8.85679 4.07422 9.13281 4.07422C9.40883 4.07422 9.63261 3.85019 9.63281 3.57422V3.51953C9.63261 2.61792 8.90166 1.88672 8 1.88672Z"></path>',
  CameraIcon: '<path d="M7 4h6l1.2 2H16a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1.8L7 4Zm3 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"/>',
  PlusIcon: '<path d="M9 3h2v6h6v2h-6v6H9v-6H3V9h6V3Z"/>',
  PlusCircleIcon: '<path d="M4.25 8a.75.75 0 0 1 .75-.75h2.25v-2.25a.75.75 0 0 1 1.5 0v2.25h2.25a.75.75 0 0 1 0 1.5h-2.25v2.25a.75.75 0 0 1-1.5 0v-2.25h-2.25a.75.75 0 0 1-.75-.75"></path><path fill-rule="evenodd" d="M8 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14m0-1.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 1 0 0 11"></path>',
  GearIcon: '<path fill-rule="evenodd" d="M6 2.176c0-.76.617-1.376 1.377-1.376h1.246c.76 0 1.376.616 1.376 1.376v.688c0 .19.126.396.358.517q.219.114.424.248c.221.144.465.152.632.056l.6-.347c.658-.38 1.5-.154 1.88.504l.622 1.08c.38.658.155 1.5-.503 1.88l-.648.373c-.163.094-.277.303-.269.56a5 5 0 0 1-.004.439c-.014.264.1.478.268.575l.653.377c.658.38.883 1.222.503 1.88l-.623 1.08a1.377 1.377 0 0 1-1.88.503l-.7-.405c-.164-.094-.401-.088-.62.048q-.164.102-.335.191c-.232.121-.358.326-.358.517v.811c0 .76-.616 1.376-1.376 1.376h-1.246c-.76 0-1.376-.616-1.376-1.376v-.81c0-.192-.127-.397-.359-.518a5 5 0 0 1-.333-.19c-.22-.138-.458-.143-.621-.049l-.7.405c-.659.38-1.5.154-1.88-.504l-.624-1.08a1.375 1.375 0 0 1 .504-1.879l.653-.377c.167-.097.282-.311.268-.575a5 5 0 0 1-.004-.439c.008-.257-.106-.465-.27-.56l-.647-.374a1.376 1.376 0 0 1-.504-1.88l.624-1.079a1.376 1.376 0 0 1 1.88-.504l.6.347c.166.096.41.088.631-.056q.205-.135.423-.248c.232-.121.359-.326.359-.517v-.688Zm2 7.324a1.5 1.5 0 1 0-.001-3.001 1.5 1.5 0 0 0 .001 3.001"></path>'
};
const iconViewBox: Record<string, string> = {
  SearchIcon: '0 0 20 20',
  EyeIcon: '0 0 20 20',
  SparkIcon: '0 0 20 20',
  NotificationIcon: '0 0 20 20',
  CameraIcon: '0 0 20 20',
  PlusIcon: '0 0 20 20',
  OnlineStoreIcon: '0 0 20 20'
};
const Icon = ({
  name,
  color = colors.icon,
  size = 20
}: {
  name: string;
  color?: string;
  size?: number;
}) => <span className="inline-flex shrink-0 items-center justify-center" style={{
  width: size,
  height: size,
  color
}} aria-hidden="true">
    <svg width={size} height={size} viewBox={iconViewBox[name] ?? '0 0 16 16'} fill="currentColor" focusable="false" dangerouslySetInnerHTML={{
    __html: iconPaths[name] ?? ''
  }} />
  
  </span>;
const navPrimary: NavItem[] = [{
  label: 'Home',
  icon: 'HomeIcon'
}, {
  label: 'Orders',
  icon: 'OrderIcon'
}, {
  label: 'Products',
  icon: 'ProductIcon',
  selected: true
}, {
  label: 'Collections',
  icon: '',
  indent: true
}, {
  label: 'Inventory',
  icon: '',
  indent: true
}, {
  label: 'Purchase orders',
  icon: '',
  indent: true
}, {
  label: 'Transfers',
  icon: '',
  indent: true
}, {
  label: 'Gift cards',
  icon: '',
  indent: true
}, {
  label: 'Customers',
  icon: 'CustomerIcon'
}, {
  label: 'Growth',
  icon: 'GrowthIcon'
}, {
  label: 'Discounts',
  icon: 'DiscountIcon'
}, {
  label: 'Content',
  icon: 'ContentIcon'
}, {
  label: 'Markets',
  icon: 'MarketIcon'
}, {
  label: 'Analytics',
  icon: 'AnalyticsIcon'
}];
const NavRow = ({
  item
}: {
  item: NavItem;
}) => {
  const isSelected = item.selected;
  return <button className={['flex w-full items-center rounded-[8px] text-left text-[13px] leading-5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#005BD3] focus:ring-offset-1', isSelected ? 'h-8' : 'h-7', item.indent ? 'pl-[46px] pr-3 font-[450]' : 'gap-3 px-3 font-[550]', isSelected ? 'border' : 'border border-transparent hover:bg-white/70'].join(' ')} style={{
    background: isSelected ? colors.surface : 'transparent',
    borderColor: isSelected ? '#D4D4D4' : 'transparent',
    color: isSelected ? colors.text : item.indent ? colors.subdued : colors.text,
    boxShadow: isSelected ? '0 1px 2px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.9)' : 'none'
  }} aria-current={isSelected ? 'page' : undefined}>
      
      {item.icon ? <Icon name={item.icon} color={isSelected ? colors.text : colors.icon} /> : null}
      <span className="truncate">{item.label}</span>
    </button>;
};
const ShopifyLogo = () => <div className="flex items-center gap-2">
    <img alt="Shopify" src="https://cdn.shopify.com/shopifycloud/web/assets/v1/vite/client/en/assets/bag-spring-26-0d4bfb7fc1af.png" className="h-[34px] w-[34px] object-contain" />
    <img alt="Shopify" src="https://cdn.shopify.com/shopifycloud/web/assets/v1/vite/client/en/assets/shopify-wordmark-monochrome-a956c7c10009.svg" className="h-[28px] w-auto object-contain" />
  </div>;
const TopBar = ({
  search,
  setSearch
}: {
  search: string;
  setSearch: (value: string) => void;
}) => <header className="grid h-14 w-full grid-cols-[300px_minmax(520px,1fr)_300px] items-center bg-[#1A1A1A] px-6 text-white">
    <div className="flex min-w-0 items-center gap-3">
      <ShopifyLogo />
      <span className="rounded-full border border-[#4A4A4A] px-2 py-1 text-[13px] italic leading-none text-[#E3E3E3] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
        Spring '26
      </span>
    </div>

    <div className="flex min-w-0 items-center justify-center gap-2">
      <label className="flex h-10 w-full max-w-[680px] items-center gap-2 rounded-[10px] border px-3 focus-within:ring-2 focus-within:ring-[#005BD3]" style={{
      background: 'linear-gradient(180deg, #303030 0%, #292929 100%)',
      borderColor: '#4A4A4A',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.35)'
    }}>
        <Icon name="SearchIcon" color="#B5B5B5" size={20} />
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search" aria-label="Search" className="h-full min-w-0 flex-1 bg-transparent text-[13px] font-[450] text-white outline-none placeholder:text-[#B5B5B5]" />
      
        <span className="ml-auto inline-flex h-6 items-center gap-1 rounded-[6px] bg-[#3A3A3A] px-1.5 text-[12px] font-[550] leading-none text-[#B5B5B5] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <span>⌘</span>
          <span>K</span>
        </span>
      </label>
      <button className="inline-flex h-10 min-w-[98px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border border-[#4A4A4A] bg-[#303030] px-3 text-[13px] font-[650] text-[#E3E3E3] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-[#363636] focus:outline-none focus:ring-2 focus:ring-[#005BD3]">
        <Icon name="EyeIcon" color="#E3E3E3" size={18} />
        View as
      </button>
    </div>

    <div className="flex min-w-0 items-center justify-end gap-3">
      <button className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#303030] focus:outline-none focus:ring-2 focus:ring-[#005BD3]" aria-label="Assistant">
        <Icon name="SparkIcon" color="#E3E3E3" size={18} />
      </button>
      <button className="relative flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#303030] focus:outline-none focus:ring-2 focus:ring-[#005BD3]" aria-label="Notifications">
        <Icon name="NotificationIcon" color="#E3E3E3" size={18} />
        <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E22C38] px-1 text-[10px] font-[700] leading-none text-white">
          1
        </span>
      </button>
      <button className="flex h-9 items-center gap-2 rounded-[8px] px-1.5 pr-2 hover:bg-[#303030] focus:outline-none focus:ring-2 focus:ring-[#005BD3]" aria-label="Store menu">
        <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#EC4899] text-[11px] font-[700] text-white">MC</span>
        <span className="text-[13px] font-[650] text-white">Maison Clay</span>
      </button>
    </div>
  </header>;
const Sidebar = () => <aside className="flex w-[248px] shrink-0 flex-col border-r px-3 py-2.5" style={{
  background: colors.nav,
  borderColor: colors.border
}}>
    <nav className="space-y-0" aria-label="Shopify admin navigation">
      {navPrimary.map(item => <NavRow key={item.label} item={item} />)}
    </nav>

    <div className="mt-3 space-y-0">
      <p className="px-3 pb-0.5 text-[13px] font-[650] leading-5" style={{
      color: colors.text
    }}>
        Sales channels <span style={{
        color: colors.subdued
      }}>›</span>
      </p>
      <NavRow item={{
      label: 'Online Store',
      icon: 'OnlineStoreIcon'
    }} />
      <NavRow item={{
      label: 'Agentic',
      icon: 'AgenticIcon'
    }} />
    </div>

    <div className="mt-3 space-y-0">
      <p className="px-3 pb-0.5 text-[13px] font-[650] leading-5" style={{
      color: colors.text
    }}>
        Apps <span style={{
        color: colors.subdued
      }}>›</span>
      </p>
      <NavRow item={{
      label: 'Add',
      icon: 'PlusCircleIcon'
    }} />
    </div>

    <div className="mt-auto space-y-2 pt-4">
      <NavRow item={{
      label: 'Settings',
      icon: 'GearIcon'
    }} />
      <div className="rounded-[12px] p-3 text-white shadow-[0_1px_1px_rgba(0,0,0,0.2)]" style={{
      background: 'linear-gradient(180deg, #001F22 0%, #001012 100%)'
    }}>
        <p className="text-[13px] font-[550] leading-5 text-[#B5B5B5]">Ends soon</p>
        <p className="mt-0.5 text-[15px] font-[650] leading-5 text-white">Subscribe for $1</p>
        <button className="mt-3 flex h-8 w-full items-center justify-center rounded-[8px] border bg-white px-3 text-[13px] font-[650] leading-5 text-[#303030] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_0_rgba(0,0,0,0.28)] focus:outline-none focus:ring-2 focus:ring-[#005BD3]" style={{
        borderColor: '#CCCCCC'
      }}>
          Select a plan
        </button>
      </div>
    </div>
  </aside>;
export const AdminShell = ({
  children,
  tabBar,
  rightSidebar,
  rightSidebarOpen = false
}: {
  children?: ReactNode;
  tabBar?: ReactNode;
  rightSidebar?: ReactNode;
  rightSidebarOpen?: boolean;
}) => {
  const [search, setSearch] = useState('');
  return <div className="flex h-screen min-h-screen w-full flex-col overflow-hidden text-[13px]" style={{
    background: colors.topbar,
    color: colors.text,
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  }}>
      
      <TopBar search={search} setSearch={setSearch} />

      <div className="relative flex min-h-0 flex-1 gap-[3px] overflow-hidden" style={{
      background: colors.topbar
    }}>
        <div className="flex min-w-0 flex-1 overflow-hidden rounded-t-[14px]" style={{
        background: colors.page
      }}>
          <Sidebar />
          <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {tabBar}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {children}
            </div>
          </section>
        </div>
        {rightSidebarOpen && rightSidebar ? <aside className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-t-[14px] border-l" style={{
        background: colors.surface,
        borderColor: colors.border
      }}>
            {rightSidebar}
          </aside> : null}
      </div>
    </div>;
};