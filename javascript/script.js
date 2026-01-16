async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url)
      if (response.ok) return response;
      throw new Error( `Status: ${response.status}`)
    } catch (err) {
      await new Promise(r => setTimeout(r, 1000))
    }
  }
  throw new Error(`Failed to fetch ${url} after ${retries} attempts.`)
}


function getShellShocker() {
  return fetchWithRetry("https://cors-anywhere.com/https://www.newegg.com/api/Common/TomorrowShellShocker")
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
        }
      }
      return filteredData
    })
}

async function getNeweggCPUs(pages = 1) {
  let filteredData = []
  let promises = []

  for (let i = 0; i < pages; i++) {
    let p = fetchWithRetry(`https://cors-anywhere.com/https://www.newegg.com/p/pl?d=CPU&page=${i}`)
      .then(response => response.text())
      .then(html => {
        const parser = new DOMParser()
        const doc = parser.parseFromString(html, "text/html")
        const items = doc.querySelectorAll(".item-cell")
        for (const item of items) {
          if (!item) continue
          const entry = {}
          const linkEl = item.querySelector('.item-title')
          entry.Title = linkEl.innerText
          const image = item.querySelector('img')
          entry.Image = image.src
          entry.DiscountedPrice = item.querySelector('.price-current strong').innerText
          const originalPrice = item.querySelector('.price-was-data')
          if(originalPrice) {
            entry.OriginalPrice = originalPrice.innerText.replace(/[^\d.]/g, '')
          } else {
            entry.OriginalPrice = entry.DiscountedPrice
          }
          entry.Link = linkEl.href
          entry.Category = "CPU"

          filteredData.push(entry)
        }
      })
      .catch(err => {
        console.log(`Fetch Error: ${err}`)
      })
    
    promises.push(p)
  }
  await Promise.all(promises)
  return filteredData
}

const searchResults = document.querySelector(".search-results")

function createItem(imageLink, title, price, link, discount, store = "Newegg") {
  let div = document.createElement('a')
  div.href = link
  div.target = ":blank"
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

let NeweggPCPartCategories = ["Case", "VGA", "Memory", "SSD", "CPU", "MB", "ACCS - PC"]

async function fetchStuff() {
  let tries = 0
  const neweggShellShockers = await getShellShocker()
  const neweggCPUS = await getNeweggCPUs(2)
  console.log(neweggShellShockers)
  for (let item of neweggCPUS) {
    if (item.Title && (item.DiscountedPrice / item.OriginalPrice) < 0.7) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), "Newegg")
    }
  }
  for (let item of neweggShellShockers) {
    if (item.Title && NeweggPCPartCategories.includes(item.Category) && (item.DiscountedPrice / item.OriginalPrice) < 0.7) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), "Newegg")
    }
  }
}

fetchStuff()