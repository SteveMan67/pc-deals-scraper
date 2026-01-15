function getShellShocker() {
  return fetch("https://cors-anywhere.com/https://www.newegg.com/api/Common/TomorrowShellShocker")
    .then(response => response.json())
    .then(response => {
      console.log(response.TodayItems)
      let filteredData = []
      for (let item in response.TodayItems) {
        filteredData.push({})
        if (response.TodayItems[item].ItemBase) {
          filteredData[item].Title = response.TodayItems[item].ItemBase.Description.Title
          filteredData[item].Image = `https://c1.neweggimages.com/productimage/nb300/${response.TodayItems[item].ItemBase.Image.Normal.ImageName}`
          filteredData[item].DiscountedPrice = response.TodayItems[item].ItemBase.FinalPrice
          filteredData[item].OriginalPrice = response.TodayItems[item].ItemBase.UnitCost
          const rawId = response.TodayItems[item].ItemBase.Item
          const cleanId = rawId.replace(/-/g, '')
          filteredData[item].Link = `https://newegg.com/p/N82E168${cleanId}`
          if (response.TodayItems[item].ItemBase.Category) {
            filteredData[item].Category = response.TodayItems[item].ItemBase.Category.RealCategoryName
          }
          console.log(filteredData[item])
        }
      }
      return filteredData
    })
}

function getNeweggCPUs() {

}

const searchResults = document.querySelector(".search-results")

function createItem(imageLink, title, price, link, discount, store = "Newegg") {
  let div = document.createElement('a')
  div.href = link
  div.classList.add("search-result")
  div.innerHTML = `
    <img src="${imageLink}">
    <div class="details">
      <h3>${title}</h3>
      <h3>$${price}</h3>
      <h3>-${discount}%</h3
      <a target=":blank" href="${link}">View on ${store}</a>
    </div>
  `
  searchResults.appendChild(div)
}

let NeweggData
let NeweggPCPartCategories = ["Case", "VGA", "Memory", "SSD", "CPU", "MB", "ACCS - PC"]

async function fetchStuff() {
  const filteredData = await getShellShocker()
  for (let item of filteredData) {
    if (item.Title && NeweggPCPartCategories.includes(item.Category)) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), "Newegg")
      
    }
  }
  NeweggData = filteredData
}

fetchStuff()